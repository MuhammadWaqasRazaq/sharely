const fs = require("fs");
const path = require("path");
const {
  isCloudinaryConfigured,
  uploadBufferToCloudinary,
} = require("../config/cloudinary");

// Yeh helper file ko sahi jagah save karta hai:
// - Cloudinary credentials hon to cloudinary.com par (folder sharely/images
//   ya sharely/videos), wapis secure_url aur public_id milta hai.
// - Na hon to purana local tareeqa: backend/uploads folder mein file,
//   wapis /uploads/... wala URL, publicId khaali.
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
  return { url: "/uploads/" + filename, publicId: "", storage: "local" };
}

// POST /api/upload
// Aik photo upload karke uska URL wapis deta hai.
// Frontend pehle yahan photo bhejta hai, URL milta hai, phir wahi URL
// post, story ya profile photo mein istemal ho jata hai.
async function uploadImage(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Photo bhejna zaroori hai" });
    }
    const saved = await saveFile(req.file, "image");
    return res.status(201).json({
      success: true,
      message: "Photo upload ho gayi",
      url: saved.url,
      publicId: saved.publicId,
      storage: saved.storage,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/upload/video
// Reel ki video upload karke uska URL wapis deta hai.
// Frontend pehle yahan video bhejta hai, phir URL reel banane mein istemal hota hai.
async function uploadVideoFile(req, res) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "Video bhejna zaroori hai" });
    }
    const saved = await saveFile(req.file, "video");
    return res.status(201).json({
      success: true,
      message: "Video upload ho gayi",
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
