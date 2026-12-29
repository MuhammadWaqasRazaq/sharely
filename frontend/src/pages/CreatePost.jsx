import { useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { uploadImageWithId, uploadVideo } from "../services/upload";

// Create page: Post/Story ke liye photo, Reel ke liye asal video.
// File pehle upload hoti hai (Cloudinary ya local, backend ka faisla),
// URL aur publicId milta hai, phir wahi post/reel/story mein save hota hai.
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

  // Apni photo chunna: upload karke preview mein dikha do.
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
      setError("Photo upload nahi hui, backend chal raha hai?");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // Reel ki video chunna: pehle preview ke liye local link banao,
  // phir upload karo aur progress dikhao. Duration preview se milti hai.
  async function handleVideoPick(event) {
    const file = event.target.files[0];
    if (!file) return;
    setError("");
    if (file.size > 50 * 1024 * 1024) {
      setError("Video 50 MB se bari hai, choti video chuno");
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
          "Video upload nahi hui, mp4/webm/mov aur 50 MB se choti rakho"
      );
      setVideoUrl("");
    } finally {
      setUploading(false);
      event.target.value = "";
    }
  }

  // Share button: type ke hisaab se post, reel ya story banata hai.
  async function handleShare(event) {
    event.preventDefault();
    setError("");
    setSharing(true);
    if (type === "reel" && (!videoUrl || videoUrl.startsWith("blob:"))) {
      setError("Pehle reel ki video upload karo");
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
      setError(err.response?.data?.message || "Share nahi ho saka, backend chal raha hai?");
    } finally {
      setSharing(false);
    }
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="page-column">
        <h2 className="page-title">Create new {type}</h2>

        <form className="card create-card" onSubmit={handleShare}>
          <div className="create-preview">
            {type === "reel" && videoUrl ? (
              <video
                className="create-video-preview"
                src={videoUrl}
                poster={imageUrl}
                controls
                loop
                playsInline
                onLoadedMetadata={(event) => setVideoDuration(event.target.duration || 0)}
              />
            ) : (
              <img src={imageUrl} alt="Preview" />
            )}

            {type === "reel" ? (
              <>
                <button
                  type="button"
                  className="pill-button gradient upload-photo-button"
                  onClick={() => videoInputRef.current?.click()}
                  disabled={uploading}
                >
                  {uploading
                    ? "Video upload ho rahi hai... " + uploadPercent + "%"
                    : videoUrl
                      ? "Doosri video chuno"
                      : "Reel ki video upload karo (mp4/webm/mov, 50 MB)"}
                </button>
                {uploading && (
                  <div className="upload-progress">
                    <div style={{ width: uploadPercent + "%" }} />
                  </div>
                )}
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/webm,video/quicktime"
                  hidden
                  onChange={handleVideoPick}
                />
                <p className="muted-text">
                  Neeche wali photo reel ka thumbnail hai, demo mein se chuno ya apni lagao.
                </p>
              </>
            ) : null}

            <button
              type="button"
              className="pill-button gradient upload-photo-button"
              onClick={() => fileInputRef.current?.click()}
              disabled={uploading}
            >
              {uploading && type !== "reel"
                ? "Upload ho rahi hai..."
                : type === "reel"
                  ? "Thumbnail photo upload karo"
                  : "Apni photo upload karo"}
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              hidden
              onChange={handlePhotoPick}
            />
            <div className="demo-image-row">
              {demoImages.map((image) => (
                <img
                  key={image}
                  src={image}
                  alt="Demo"
                  className={image === imageUrl ? "demo-thumb selected" : "demo-thumb"}
                  onClick={() => setImageUrl(image)}
                />
              ))}
            </div>
          </div>

          <div className="create-form">
            {error && <p className="error-box">{error}</p>}

            <label>Type</label>
            <div className="chip-row">
              {["post", "reel", "story"].map((option) => (
                <button
                  key={option}
                  type="button"
                  className={type === option ? "chip active" : "chip"}
                  onClick={() => setType(option)}
                >
                  {option === "post" ? "Post" : option === "reel" ? "Reel" : "Story"}
                </button>
              ))}
            </div>

            <label>{type === "reel" ? "Thumbnail URL" : "Image URL"}</label>
            <input value={imageUrl} onChange={(event) => setImageUrl(event.target.value)} />
            {type === "reel" && (
              <>
                <label>Video URL</label>
                <input
                  value={videoUrl.startsWith("blob:") ? "" : videoUrl}
                  onChange={(event) => setVideoUrl(event.target.value)}
                  placeholder="Video upload karo ya MP4 ka link likho"
                />
              </>
            )}

            <label>Caption</label>
            <textarea
              value={caption}
              onChange={(event) => setCaption(event.target.value)}
              placeholder="Write a caption..."
              rows="4"
            />

            {type !== "story" && (
              <>
                <label>Location</label>
                <input
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="Add location"
                />
              </>
            )}

            <button type="submit" className="gradient-button" disabled={sharing || uploading}>
              {sharing ? "Sharing..." : type === "story" ? "Story lagao" : "Share"}
            </button>
          </div>
        </form>
      </main>
    </div>
  );
}

export default CreatePost;
