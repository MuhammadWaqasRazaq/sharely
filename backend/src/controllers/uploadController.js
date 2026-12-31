const fs = require("fs");
const path = require("path");
const {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} = require("../config/cloudinary");

// This helper saves the file in the right place:
// - If Cloudinary credentials exist, save on cloudinary.com (folder sharely/images
//   or sharely/videos) and get back secure_url and public_id.
// - If not, use the old local approach: file in backend/uploads folder,
//   return an /uploads/... URL with an empty publicId.
async function saveFile(file, kind) {
  if (isCloudinaryConfigured()) {
    const folder = kind === "video" ? "sharely/videos" : "sharely/images";
    const resourceType = kind === "video" ? "video" : "image";
    const result = await uploadBufferToCloudinary(file.buffer, folder, resourceType);
    return { url: result.url, publicId: result.publicId, storage: "cloudinary" };
  }

  const uploadFolder = path.join(__dirname, "..", "..", "uploads");
  if (!fs.existsSync(uploadFolder)) fs.mkdirSync(uploadFolder, { recursive: true });
  const safeName = file.originalname.replace(/[^a-zA-Z0-9.]/g, "-");
  const filename = Date.now() + "-" + safeName;
  fs.writeFileSync(path.join(uploadFolder, filename), file.buffer);

  // In production the frontend is on another domain, so a relative /uploads URL
  // would point to the frontend. Use the backend's public URL instead.
  const baseUrl = (process.env.BACKEND_URL || process.env.RENDER_EXTERNAL_URL || "").replace(/\/$/, "");
  return { url: baseUrl + "/uploads/" + filename, publicId: "", storage: "local" };
}

// POST /api/upload
// Uploads a photo and returns its URL.
// The frontend first sends the photo here, gets the URL, and then that URL
// is used for a post, story, or profile photo.
async function uploadImage(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "A photo is required" });
    }
    const saved = await saveFile(req.file, "image");
    return res.status(201).json({
      success: true,
      message: "Photo uploaded",
      url: saved.url,
      publicId: saved.publicId,
      storage: saved.storage,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/upload/video
// Uploads a reel video and returns its URL.
// The frontend first sends the video here, then the URL is used to create the reel.
async function uploadVideoFile(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "A video is required" });
    }
    const saved = await saveFile(req.file, "video");
    return res.status(201).json({
      success: true,
      message: "Video uploaded",
      url: saved.url,
      publicId: saved.publicId,
      storage: saved.storage,
      size: req.file.size,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = { uploadImage, uploadVideoFile };
