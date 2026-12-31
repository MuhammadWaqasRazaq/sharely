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
    if (!me?._id || String(userId) === String(me._id)) return;
    setGroups((oldGroups) =>
      oldGroups.map((group) => {
        if (String(group.user._id) !== String(userId)) return group;
        const stories = group.stories.map((story) => {
          if (String(story._id) !== String(storyId)) return story;
          const viewers = story.viewers || [];
          if (viewers.some((id) => String(id) === String(me._id))) return story;
          return { ...story, viewers: [...viewers, me._id] };
        });
        const hasUnseen = stories.some(
          (story) => !(story.viewers || []).some((id) => String(id) === String(me?._id))
        );
        return { ...group, stories, hasUnseen };
      })
    );
  }

  // Remove a deleted story from the local bar so its ring updates immediately.
  function handleStoryDeleted(storyId) {
    setGroups((oldGroups) =>
      oldGroups
        .map((group) => ({
          ...group,
          stories: group.stories.filter((story) => String(story._id) !== String(storyId)),
        }))
        .filter((group) => group.stories.length > 0)
    );
  }

  // Ring ka daira: unseen ho to gradient, warna gray.
  const ringClass = (hasUnseen) =>
    `relative h-[66px] w-[66px] rounded-full p-[3px] max-md:h-[58px] max-md:w-[58px] ${
      hasUnseen ? "bg-gradient-to-br from-brand to-coral" : "bg-[#e5e7eb]"
    }`;

  return (
    <>
      <div className="no-scrollbar flex gap-5 overflow-x-auto rounded-3xl border border-line bg-white p-5 shadow-card dark:border-night-line dark:bg-night-card max-md:gap-3.5 max-md:p-3.5">
        {/* Mera ring: story hai to click par khulegi, + dabao to nayi lagegi */}
        <div className="flex-none text-center">
          <div
            className={
              myGroup
                ? ringClass(true)
                : "relative h-[66px] w-[66px] rounded-full max-md:h-[58px] max-md:w-[58px]"
            }
            onClick={() => myGroup && setViewerIndex(0)}
            style={{ cursor: myGroup ? "pointer" : "default" }}
          >
            <img src={me?.profilePic || "/images/image_1.jpg"} alt="Your story" className="h-full w-full rounded-full border-[3px] border-white object-cover" />
            <span
              className="absolute bottom-0 right-0 flex h-5 w-5 cursor-pointer items-center justify-center rounded-full border-2 border-white bg-brand text-sm font-extrabold text-white"
              onClick={(event) => {
                event.stopPropagation();
                fileInputRef.current?.click();
              }}
            >
              +
            </span>
          </div>
          <p className="mt-1.75 text-xs text-[#4b5563] dark:text-night-muted">
            {uploading ? "Lag rahi hai..." : "Your story"}
          </p>
          <input ref={fileInputRef} type="file" accept="image/*" hidden onChange={handleAddStory} />
        </div>

        {otherGroups.map((group, index) => (
          <div className="flex-none text-center" key={group.user._id}>
            <div
              className={ringClass(group.hasUnseen)}
              onClick={() => setViewerIndex(myGroup ? index + 1 : index)}
              style={{ cursor: "pointer" }}
            >
              <img
                src={group.user.profilePic || "/images/image_1.jpg"}
                alt={group.user.username}
                className="h-full w-full rounded-full border-[3px] border-white object-cover"
              />
            </div>
            <p className="mt-1.75 text-xs text-[#4b5563] dark:text-night-muted">{group.user.username}</p>
          </div>
        ))}
      </div>

      {viewerIndex !== null && (
        <StoryViewer
          groups={orderedGroups}
          startGroupIndex={viewerIndex}
          onClose={() => setViewerIndex(null)}
          onSeen={markSeen}
          onDeleted={handleStoryDeleted}
        />
      )}
    </>
  );
}

export default StoriesBar;
