import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import { getSocket } from "../services/socket";
import { useAuth } from "../context/AuthContext";

// StoryViewer: the full-screen view opened by clicking a story.
// Progress bars run at the top, each story automatically moves to the next
// after 5 seconds, clicking the sides goes forward/back, like and reply at the bottom.
// A reply becomes a message directly in that user's chat.
function timeAgo(dateValue) {
  if (!dateValue) return "";
  const seconds = Math.max(0, Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000));
  if (seconds < 60) return "just now";
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return minutes + "m ago";
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return hours + "h ago";
  return Math.floor(hours / 24) + "d ago";
}

function StoryViewer({ groups, startGroupIndex, onClose, onSeen, onDeleted }) {
  const { user: me } = useAuth();
  const [groupIndex, setGroupIndex] = useState(startGroupIndex);
  const [storyIndex, setStoryIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const [replyText, setReplyText] = useState("");
  const [likedIds, setLikedIds] = useState({});
  const [sentNote, setSentNote] = useState("");
  const [paused, setPaused] = useState(false);
  const timerRef = useRef(null);

  const group = groups[groupIndex];
  const story = group?.stories[storyIndex];
  const isMine = String(group?.user?._id) === String(me?._id);
  const realViewCount = new Set(
    (story?.viewers || [])
      .map((id) => String(id))
      .filter((id) => id !== String(group?.user?._id))
  ).size;

  // Go to the next story; if the group ends, next user; if all end, close.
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

  // Go back to the previous story.
  function prevStory() {
    if (storyIndex > 0) {
      setStoryIndex(storyIndex - 1);
    } else if (groupIndex > 0) {
      const prevGroup = groups[groupIndex - 1];
      setGroupIndex(groupIndex - 1);
      setStoryIndex(prevGroup.stories.length - 1);
    }
  }

  // On each story open: mark it seen and reset the progress.
  useEffect(() => {
    if (!story) return;
    setProgress(0);
    setPaused(false);
    setSentNote("");

    // Report the view to the backend (REST) and also via socket, so the ring turns gray.
    if (!isMine && !String(story._id).startsWith("sample")) {
      api.post("/stories/" + story._id + "/view").catch(() => {});
      getSocket()?.emit("storyViewed", story._id);
    }
    if (onSeen) onSeen(group.user._id, story._id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupIndex, storyIndex]);

  // Progress bar: completes in 5 seconds; stops when paused.
  useEffect(() => {
    if (!story || paused) return;
    const id = setInterval(() => {
      setProgress((old) => Math.min(old + 0.01, 1));
    }, 50);
    return () => clearInterval(id);
  }, [story, paused, groupIndex, storyIndex]);

  // Next story when the progress completes.
  useEffect(() => {
    if (progress >= 1 && story) nextStory();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [progress]);

  // Hold (mouse button / finger) on the story pauses it; release resumes.
  useEffect(() => {
    if (!paused) return;
    function resume() {
      setPaused(false);
    }
    window.addEventListener("pointerup", resume);
    window.addEventListener("pointercancel", resume);
    return () => {
      window.removeEventListener("pointerup", resume);
      window.removeEventListener("pointercancel", resume);
    };
  }, [paused]);

  function handlePointerDown(event) {
    if (event.target.closest("button, input, textarea, a")) return;
    setPaused(true);
  }

  // Story like/unlike, the heart button.
  async function handleLike() {
    const alreadyLiked = likedIds[story._id];
    setLikedIds({ ...likedIds, [story._id]: !alreadyLiked });
    if (!String(story._id).startsWith("sample")) {
      try {
        await api.post("/stories/" + story._id + "/like");
      } catch (error) {
        // If the backend is down, only the heart color changes.
      }
    }
  }

  // Send a reply: the backend turns it into a message in the story owner's chat.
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

  // Delete your own story.
  async function handleDelete() {
    const isSample = String(story._id).startsWith("sample");
    if (!isSample) {
      try {
        await api.delete("/stories/" + story._id);
      } catch (error) {
        setSentNote("Delete failed, try again");
        return;
      }
    }
    if (onDeleted) onDeleted(story._id);
    onClose();
  }

  // Keyboard left/right arrows to move between stories.
  useEffect(() => {
    function onKeyDown(event) {
      if (event.target?.tagName === "INPUT" || event.target?.tagName === "TEXTAREA") return;
      if (event.key === "ArrowLeft") prevStory();
      else if (event.key === "ArrowRight") nextStory();
      else if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [groupIndex, storyIndex, groups]);

  if (!group || !story) return null;

  // On small screens the viewer takes the full screen.
  const pillButton = "rounded-full bg-black/35 px-3 py-1.5 font-extrabold text-white";

  return (
    <div
      className="fixed inset-0 z-[150] flex items-center justify-center bg-[rgba(12,6,28,0.92)] p-2"
      onClick={onClose}
    >
      <div
        className="relative h-[min(760px,94vh)] w-[min(430px,94vw)] overflow-hidden rounded-3xl bg-black max-md:h-[min(760px,100dvh)] max-md:w-[min(430px,100vw)] max-md:rounded-2xl [@media(max-height:520px)]:h-[100dvh] [@media(max-height:520px)]:w-auto [@media(max-height:520px)]:rounded-[10px]"
        onClick={(event) => event.stopPropagation()}
        onPointerDown={handlePointerDown}
      >
        <img
          className="h-full w-full select-none object-cover"
          src={story.image}
          alt={story.caption || "Story"}
          draggable={false}
        />

        {/* Top progress bars, one for each story */}
        <div className="absolute left-3.5 right-3.5 top-3.5 z-[3] flex gap-1.5">
          {group.stories.map((item, index) => (
            <div key={item._id} className="h-[3.5px] flex-1 overflow-hidden rounded-full bg-white/35">
              <div
                className="h-full rounded-full bg-white"
                style={{
                  width:
                    index < storyIndex ? "100%" : index === storyIndex ? progress * 100 + "%" : "0%",
                }}
              />
            </div>
          ))}
        </div>

        <div className="absolute left-4 right-4 top-[30px] z-[3] flex items-center gap-2.5 text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.6)] max-[520px]:gap-[7px]">
          <img
            src={group.user.profilePic || "/images/image_1.jpg"}
            alt={group.user.username}
            className="h-[38px] w-[38px] rounded-full border-2 border-white object-cover"
          />
          <b className="truncate">{group.user.username}</b>
          <span className="flex-none text-[12px] opacity-80">{timeAgo(story.createdAt)}</span>
          <span className="truncate text-[13px] opacity-90">{story.caption}</span>
          <div className="ml-auto flex flex-none items-center gap-2">
            {isMine && (
              <button className={`${pillButton} text-[12.5px]`} onClick={handleDelete}>
                Delete
              </button>
            )}
            <button className={`${pillButton} text-[15px]`} onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        {/* Click on the empty side areas = back / forward */}
        <button className="absolute inset-y-0 left-0 z-[2] w-[32%]" onClick={prevStory} aria-label="Previous story" />
        <button className="absolute inset-y-0 right-0 z-[2] w-[32%]" onClick={nextStory} aria-label="Next story" />

        {/* Visible left/right buttons to move between stories */}
        <button
          type="button"
          onClick={prevStory}
          disabled={groupIndex === 0 && storyIndex === 0}
          className="absolute left-2 top-1/2 z-[4] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-2xl leading-none text-white transition hover:bg-black/60 disabled:opacity-25"
          aria-label="Previous story"
        >
          ‹
        </button>
        <button
          type="button"
          onClick={nextStory}
          className="absolute right-2 top-1/2 z-[4] flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 text-2xl leading-none text-white transition hover:bg-black/60"
          aria-label="Next story"
        >
          ›
        </button>

        {isMine ? (
          <div className="absolute bottom-[18px] left-4 right-4 z-[3] flex items-center gap-2.5">
            <span className="font-bold text-white [text-shadow:0_1px_8px_rgba(0,0,0,0.6)]">
              {realViewCount} views · {story.likes?.length || 0} likes
            </span>
          </div>
        ) : (
          <form
            className="absolute bottom-[18px] left-4 right-4 z-[3] flex items-center gap-2.5 max-md:gap-2"
            onSubmit={handleReply}
          >
            <input
              value={replyText}
              onChange={(event) => setReplyText(event.target.value)}
              placeholder={"Reply to " + group.user.username + "..."}
              className="h-[46px] min-w-0 flex-1 rounded-full border-[1.5px] border-white/75 bg-black/25 px-[18px] text-white outline-none placeholder:text-white/85"
            />
            <button
              type="button"
              className={`text-3xl leading-none ${likedIds[story._id] ? "text-coral" : "text-white"}`}
              onClick={handleLike}
              aria-label="Story like"
            >
              ♥
            </button>
            <button
              type="submit"
              className="rounded-full bg-gradient-to-r from-brand to-coral px-5 py-3 font-extrabold text-white max-[520px]:px-3.5 max-[520px]:py-2.5"
            >
              Send
            </button>
          </form>
        )}
        {paused && (
          <div className="pointer-events-none absolute left-1/2 top-1/2 z-[4] -translate-x-1/2 -translate-y-1/2 rounded-full bg-black/50 px-4 py-2 text-[13px] font-extrabold text-white">
            Paused
          </div>
        )}
        {sentNote && (
          <div className="absolute bottom-[84px] left-1/2 z-[3] -translate-x-1/2 rounded-full bg-black/55 px-4 py-2 text-[13px] font-bold text-white">
            {sentNote}
          </div>
        )}
      </div>
    </div>
  );
}

export default StoryViewer;
