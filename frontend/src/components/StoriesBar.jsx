import { useEffect, useRef, useState } from "react";
import api from "../services/api";
import { uploadImageWithId } from "../services/upload";
import { useAuth } from "../context/AuthContext";
import { sampleStoryGroups } from "../data/sampleData";
import StoryViewer from "./StoryViewer";

// StoriesBar home feed ke upar wali rings wali patti hai.
// Pehla ring tumhara hai: photo chuno to story lag jati hai.
// Baaki rings par click karne se StoryViewer khulta hai.
// Na dekhi story ka ring rang-daar, dekhi hui ka gray.
function StoriesBar() {
  const { user: me } = useAuth();
  const [groups, setGroups] = useState([]);
  const [viewerIndex, setViewerIndex] = useState(null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef(null);

  // Stories backend se lao, khaali hon to sample stories dikhao.
  async function loadStories() {
    try {
      const response = await api.get("/stories");
      if (response.data.groups.length > 0) {
        setGroups(response.data.groups);
        return;
      }
      setGroups(sampleStoryGroups);
    } catch (error) {
      setGroups(sampleStoryGroups);
    }
  }

  // Page khulne par stories lao.
  useEffect(() => {
    loadStories();
  }, []);

  // Meri apni story hai ya nahi, pehla ring usi hisaab se dikhta hai.
  const myGroup = groups.find((group) => String(group.user._id) === String(me?._id));
  const otherGroups = groups.filter((group) => String(group.user._id) !== String(me?._id));
  const orderedGroups = myGroup ? [myGroup, ...otherGroups] : otherGroups;

  // Photo chunne par: pehle upload, phir story banao, phir list dobara lao.
  async function handleAddStory(event) {
    const file = event.target.files[0];
    if (!file) return;
    setUploading(true);
    try {
      const uploaded = await uploadImageWithId(file);
      await api.post("/stories", {
        image: uploaded.url,
        imagePublicId: uploaded.publicId,
        caption: "",
      });
      await loadStories();
    } catch (error) {
      alert("Story nahi lagi, backend chal raha hai?");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // Story dekhne ke baad ring gray karne ke liye local halat badal do.
  function markSeen(userId, storyId) {
    setGroups((oldGroups) =>
      oldGroups.map((group) => {
        if (String(group.user._id) !== String(userId)) return group;
        const stories = group.stories.map((story) =>
          String(story._id) === String(storyId)
            ? { ...story, viewers: [...(story.viewers || []), me?._id] }
            : story
        );
        const hasUnseen = stories.some(
          (story) => !(story.viewers || []).some((id) => String(id) === String(me?._id))
        );
        return { ...group, stories, hasUnseen };
      })
    );
  }

  return (
    <>
      <div className="card stories-card">
        {/* Mera ring: story hai to click par khulegi, + dabao to nayi lagegi */}
        <div className="story">
          <div
            className={myGroup ? "story-ring" : "story-ring gray"}
            onClick={() => myGroup && setViewerIndex(0)}
            style={{ cursor: myGroup ? "pointer" : "default" }}
          >
            <img src={me?.profilePic || "/images/image_1.jpg"} alt="Your story" />
            <span
              className="story-plus"
              onClick={(event) => {
                event.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              +
            </span>
          </div>
          <p>{uploading ? "Lag rahi hai..." : "Your story"}</p>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            hidden
            onChange={handleAddStory}
          />
        </div>

        {otherGroups.map((group, index) => (
          <div className="story" key={group.user._id}>
            <div
              className={group.hasUnseen ? "story-ring" : "story-ring gray"}
              onClick={() => setViewerIndex(myGroup ? index + 1 : index)}
              style={{ cursor: "pointer" }}
            >
              <img src={group.user.profilePic || "/images/image_1.jpg"} alt={group.user.username} />
            </div>
            <p>{group.user.username}</p>
          </div>
        ))}
      </div>

      {viewerIndex !== null && (
        <StoryViewer
          groups={orderedGroups}
          startGroupIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onSeen={markSeen}
        />
      )}
    </>
  );
}

export default StoriesBar;
