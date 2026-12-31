// Photo and video upload middleware (multer).
// The file first arrives in memory (RAM), then uploadController decides:
// if Cloudinary credentials are present, the file goes to cloudinary.com;
// otherwise it is saved in the backend/uploads folder.
// This way both modes work with the same code.

const multer = require("multer");

// Memory storage: the file is not written to disk; it is available in req.file.buffer.
const storage = multer.memoryStorage();

// Accept only image files, not video or other files.
function imageOnly(req, file, cb) {
  if (file.mimetype.startsWith("image/")) cb(null, true);
  else cb(new Error("Only photos can be uploaded"));
}

// One photo, maximum 5 MB.
const upload = multer({
  storage,
  fileFilter: imageOnly,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Separate check for reel videos: only mp4, webm, or mov (quicktime).
// mp4/webm work best in browsers, and mov comes from iPhone.
function videoOnly(req, file, cb) {
  const allowed = ["video/mp4", "video/webm", "video/quicktime"];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Only mp4, webm, or mov videos can be uploaded"));
}

// One video, maximum 50 MB. Videos are larger than photos,
// so the limit is kept higher.
const uploadVideo = multer({
  storage,
  fileFilter: videoOnly,
  limits: { fileSize: 50 * 1024 * 1024 },
});

module.exports = { upload, uploadVideo };
