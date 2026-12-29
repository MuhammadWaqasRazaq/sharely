import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import { getSocket } from "../services/socket";
import { useAuth } from "../context/AuthContext";

// StoryViewer: story par click karne se khulne wali poori screen.
// Upar progress bars chalti hain, har story 5 second baad khud agli par
// chali jati hai, side par click se aagay/peeche, neechay like aur reply.
// Reply seedha us user ki chat mein message ban kar jata hai.
function StoryViewer({ groups, startGroupIndex, onClose, onSeen }) {
  const { user: me } = useAuth();
  const [groupIndex, setGroupIndex] = useState(startGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState("");
  const [likedIds, setLikedIds] = useState({});
  const [sentNote, setSentNote] = useState("");
  const timerRef = useRef(null);

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const isMine = String(group?.user?._id) === String(me?._id);

  // Agli story par jao, group khatam ho to agla user, sab khatam to band.
  function nextStory() {
    if (storyIndex < group.stories.length - 1) {
      setStoryIndex(storyIndex + 1);
    } else if (groupIndex < groups.length - 1) {
      setGroupIndex(groupIndex + 1);
      setStoryIndex(0);
    } else {
      onClose();
    }
  }

  // Pichli story par wapis jao.
  function prevStory() {
    if (storyIndex > 0) {
      setStoryIndex(storyIndex - 1);
    } else if (groupIndex > 0) {
      const prevGroup = groups[groupIndex - 1];
      setGroupIndex(groupIndex - 1);
      setStoryIndex(prevGroup.stories.length - 1);
    }
  }

  // Har story khulne par: seen mark karo aur 5 second ki progress chalao.
  useEffect(() => {
    if (!story) return;
    setProgress(0);
    setSentNote("");

    // Seen backend ko batao (REST) aur socket se bhi, taake ring gray ho jaye.
    if (!isMine && !String(story._id).startsWith("sample")) {
      api.post("/stories/" + story._id + "/view").catch(() => {});
      getSocket()?.emit("storyViewed", story._id);
    }
    if (onSeen) onSeen(group.user._id, story._id);

    // Progress bar: har 50ms mein thora barhao, 5 second mein poora.
    const startedAt = Date.now();
    timerRef.current = setInterval(() => {
      const done = (Date.now() - startedAt) / 5000;
      setProgress(Math.min(done, 1));
      if (done >= 1) {
        clearInterval(timerRef.current);
        nextStory();
      }
    }, 50);
    return () => clearInterval(timerRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupIndex, storyIndex]);

  // Story like/unlike, dil wala button.
  async function handleLike() {
    const alreadyLiked = likedIds[story._id];
    setLikedIds({ ...likedIds, [story._id]: !alreadyLiked });
    if (!String(story._id).startsWith("sample")) {
      try {
        await api.post("/stories/" + story._id + "/like");
      } catch (error) {
        // Backend band ho to sirf dil ka rang badalta hai.
      }
    }
  }

  // Reply bhejna: backend isay message bana kar story walay ki chat mein dalta hai.
  async function handleReply(event) {
    event.preventDefault();
    if (!replyText.trim()) return;
    const text = replyText;
    setReplyText("");
    setSentNote("Reply bhej diya");
    if (!String(story._id).startsWith("sample")) {
      try {
        await api.post("/stories/" + story._id + "/reply", { text });
      } catch (error) {
        setSentNote("Reply nahi gaya, backend chal raha hai?");
      }
    }
  }

  // Apni story delete karna.
  async function handleDelete() {
    try {
      await api.delete("/stories/" + story._id);
    } catch (error) {
      // Sample story sirf screen se hat ti hai.
    }
    onClose();
  }

  if (!group || !story) return null;

  return (
    <div className="story-viewer-backdrop" onClick={onClose}>
      <div className="story-viewer" onClick={(event) => event.stopPropagation()}>
        <img className="story-viewer-photo" src={story.image} alt={story.caption || "Story"} />

        {/* Upar wali progress bars, har story ke liye aik */}
        <div className="story-progress-row">
          {group.stories.map((item, index) => (
            <div className="story-progress-track" key={item._id}>
              <div
                className="story-progress-fill"
                style={{
                  width:
                    index < storyIndex ? "100%" : index === storyIndex ? progress * 100 + "%" : "0%",
                }}
              />
            </div>
          ))}
        </div>

        <div className="story-viewer-head">
          <img src={group.user.profilePic || "/images/image_1.jpg"} alt={group.user.username} />
          <b>{group.user.username}</b>
          <span>{story.caption}</span>
          {isMine && (
            <button className="story-delete" onClick={handleDelete}>Delete</button>
          )}
          <button className="story-close" onClick={onClose}>×</button>
        </div>

        {/* Side walay khaali hisay par click = peeche / aagay */}
        <button className="story-nav left" onClick={prevStory} aria-label="Pichli story" />
        <button className="story-nav right" onClick={nextStory} aria-label="Agli story" />

        {isMine ? (
          <div className="story-viewer-foot">
            <span className="story-seen-note">
              {story.viewers?.length || 0} logon ne dekhi · {story.likes?.length || 0} likes
            </span>
          </div>
        ) : (
          <form className="story-viewer-foot" onSubmit={handleReply}>
            <input
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              placeholder={"Reply to " + group.user.username + "..."}
            />
            <button
              type="button"
              className={likedIds[story._id] ? "story-like liked" : "story-like"}
              onClick={handleLike}
            >
              ♥
            </button>
            <button type="submit" className="story-send">Send</button>
          </form>
        )}
        {sentNote && <div className="story-sent-note">{sentNote}</div>}
      </div>
    </div>
  );
}

export default StoryViewer;
