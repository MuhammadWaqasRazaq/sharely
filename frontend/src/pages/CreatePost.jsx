import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import api from "../services/api";
import { uploadImageWithId, uploadVideo } from "../services/upload";
import { btnChip, btnGradient, chipActive, errorBox, fieldClass, pageColumn } from "../ui";

// Create page: a photo for Post/Story, an actual video for Reel.
// The file is uploaded first (Cloudinary or local, decided by the backend),
// then the URL and publicId are returned and saved into the post/reel/story.
// On large screens the preview is on the left and the form on the right; on mobile they stack vertically.
const demoImages = [
  "/images/image_3.jpg",
  "/images/image_4.jpg",
  "/images/image_5.jpg",
  "/images/image_6.jpg",
  "/images/image_7.jpg",
  "/images/image_8.jpg",
];

function CreatePost() {
  const [imageUrl, setImageUrl] = useState(demoImages[0]);
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [type, setType] = useState("post");
  const [error, setError] = useState("");
  const [sharing, setSharing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [imagePublicId, setImagePublicId] = useState("");
  const [videoUrl, setVideoUrl] = useState("");
  const [videoPublicId, setVideoPublicId] = useState("");
  const [videoDuration, setVideoDuration] = useState(0);
  const [uploadPercent, setUploadPercent] = useState(0);
  const fileInputRef = useRef(null);
  const videoInputRef = useRef(null);
  const navigate = useNavigate();

  const labelClass = "mb-[7px] mt-3.5 block text-[13px] font-bold";
  const mutedText = "text-sm text-muted dark:text-night-muted";

  // select photo for post/story: upload and preview.
  async function handlePhotoPick(event) {
    const file = event.target.files[0];
    if (!file) return;
    setUploading(true);
    setError("");
    try {
      const result = await uploadImageWithId(file);
      setImageUrl(result.url);
      setImagePublicId(result.publicId);
    } catch (err) {
      setError("Photo not uploaded. Try again later or use a smaller size image.");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // Picks the reel video: first create a local link for preview,
  // then upload and show progress. Duration is read from the preview.
  async function handleVideoPick(event) {
    const file = event.target.files[0];
    if (!file) return;
    setError("");
    if (file.size > 50 * 1024 * 1024) {
      setError("Video size should be less than 50 MB. Please select a smaller video.");
      event.target.value = "";
      return;
    }
    setVideoUrl(URL.createObjectURL(file));
    setUploading(true);
    setUploadPercent(0);
    try {
      const result = await uploadVideo(file, setUploadPercent);
      setVideoUrl(result.url);
      setVideoPublicId(result.publicId);
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Video not uploaded. Please use a supported format (mp4/webm/mov) and a file smaller than 50 MB."
      );
      setVideoUrl("");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // Share button: creates a post, reel, or story based on the selected type.
  async function handleShare(event) {
    event.preventDefault();
    setError("");
    setSharing(true);
    if (type === "reel" && (!videoUrl || videoUrl.startsWith("blob:"))) {
      setError("Please upload a reel video before sharing.");
      setSharing(false);
      return;
    }
    try {
      if (type === "story") {
        await api.post("/stories", { image: imageUrl, imagePublicId, caption });
        navigate("/");
      } else if (type === "reel") {
        await api.post("/posts", {
          type,
          video: videoUrl,
          videoPublicId,
          thumbnail: imageUrl,
          imageUrl,
          imagePublicId,
          duration: Math.round(videoDuration),
          caption,
          location,
        });
        navigate("/reels");
      } else {
        await api.post("/posts", { imageUrl, imagePublicId, caption, location, type });
        navigate("/");
      }
    } catch (err) {
      setError(err.response?.data?.message || "Something went wrong, try again later");
    } finally {
      setSharing(false);
    }
  }

  return (
    <AppLayout>
      <main className={pageColumn}>
        <h2 className="mb-2 text-[28px] font-bold max-md:text-[23px] max-[520px]:text-[21px]">
          Create new {type}
        </h2>

        <form
          className="mt-2 grid grid-cols-2 gap-6.5 rounded-3xl border border-line bg-white p-6 shadow-card dark:border-night-line dark:bg-night-card max-md:grid-cols-1 max-md:gap-5 max-[520px]:p-3.5"
          onSubmit={handleShare}
        >
          {/* Left: preview + upload buttons + demo photos */}
          <div>
            {type === "reel" && videoUrl ? (
              <video
                className="block aspect-9/16 max-h-130 w-full rounded-[18px] bg-black object-cover"
                src={videoUrl}
                poster={imageUrl}
                controls
                loop
                playsInline
                onLoadedMetadata={(event) => setVideoDuration(event.target.duration || 0)}
              />
            ) : (
              <img
                src={imageUrl}
                alt="Preview"
                className="aspect-square w-full rounded-[18px] object-cover max-md:aspect-4/3 max-md:max-h-105"
              />
            )}

            {type === "reel" ? (
              <>
                <button
                  type="button"
                  className={`${btnGradient} mt-3.5 h-11.5 w-full`}
                  onClick={() => videoInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading
                    ? "Video is uploading... " + uploadPercent + "%"
                    : videoUrl
                      ? "Change video"
                      : "Upload reel (mp4/webm/mov, 50 MB)"}
                </button>
                {uploading && (
                  <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#f0ebfa] dark:bg-night-surface">
                    <div
                      className="h-full bg-linear-to-r from-brand to-coral transition-[width] duration-200"
                      style={{ width: uploadPercent + "%" }}
                    />
                  </div>
                )}
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  hidden
                  onChange={handleVideoPick}
                />
                <p className={`mt-2 ${mutedText}`}>
                  Next, upload a thumbnail for your reel.
                </p>
              </>
            ) : null}

            <button
              type="button"
              className={`${btnGradient} mt-3.5 h-11.5 w-full`}
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading && type !== "reel"
                ? "Upload ho rahi hai..."
                : type === "reel"
                  ? "upload thumbnail"
                  : "Upload photo (Post/Story)"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handlePhotoPick}
            />

            <div className="mt-3 flex flex-wrap gap-2.25">
              {demoImages.map((image) => (
                <img
                  key={image}
                  src={image}
                  alt="Demo"
                  className={`h-14.5 w-14.5 cursor-pointer rounded-xl border-[3px] object-cover ${
                    image === imageUrl ? "border-brand" : "border-transparent"
                  }`}
                  onClick={() => setImageUrl(image)}
                />
              ))}
            </div>
          </div>

          {/* Right: type, caption, location, and share button */}
          <div className="flex flex-col">
            {error && <p className={errorBox}>{error}</p>}

            <label className={labelClass}>Type</label>
            <div className="flex flex-wrap gap-2.5">
              {["post", "reel", "story"].map((option) => (
                <button
                  key={option}
                  type="button"
                  className={`${btnChip} ${type === option ? chipActive : ""}`}
                  onClick={() => setType(option)}
                >
                  {option === "post" ? "Post" : option === "reel" ? "Reel" : "Story"}
                </button>
              ))}
            </div>

            <label className={labelClass}>{type === "reel" ? "Thumbnail URL" : "Image URL"}</label>
            <input
              className={`${fieldClass} py-3`}
              value={imageUrl}
              onChange={(event) => setImageUrl(event.target.value)}
            />
            {type === "reel" && (
              <>
                <label className={labelClass}>Video URL</label>
                <input
                  className={`${fieldClass} py-3`}
                  value={videoUrl.startsWith("blob:") ? "" : videoUrl}
                  onChange={(event) => setVideoUrl(event.target.value)}
                  placeholder="Paste video URL here (mp4/webm/mov)"
                />
              </>
            )}

            <label className={labelClass}>Caption</label>
            <textarea
              className={`${fieldClass} py-3`}
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Write a caption..."
              rows="4"
            />

            {type !== "story" && (
              <>
                <label className={labelClass}>Location</label>
                <input
                  className={`${fieldClass} py-3`}
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Add location"
                />
              </>
            )}

            <button type="submit" className={`${btnGradient} mt-5.5`} disabled={sharing || uploading}>
              {sharing ? "Sharing..." : type === "story" ? "Story lagao" : "Share"}
            </button>
          </div>
        </form>
      </main>
    </AppLayout>
  );
}

export default CreatePost;
