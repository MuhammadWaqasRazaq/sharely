// Photo aur video upload ka middleware (multer).
// File pehle memory (RAM) mein aati hai, phir uploadController faisla
// karta hai: Cloudinary credentials hon to file cloudinary.com par jati
// hai, warna backend/uploads folder mein save ho jati hai.
// Is tareeqay se dono modes aik hi code se chal jate hain.

const multer = require("multer");

// Memory storage: file disk par nahi, req.file.buffer mein milti hai.
const storage = multer.memoryStorage();

// Sirf image files qabool karo, video ya doosri file nahi.
function imageOnly(req, file, cb) {
  if (file.mimetype.startsWith("image/")) cb(null, true);
  else cb(new Error("Sirf photo upload ho sakti hai"));
}

// Aik photo, zyada se zyada 5 MB.
const upload = multer({
  storage,
  fileFilter: imageOnly,
  limits: { fileSize: 5 * 1024 * 1024 },
});

// Reel ki video ke liye alag check: sirf mp4, webm ya mov (quicktime).
// Browser mein mp4/webm sab se achay chalte hain, mov iPhone se aata hai.
function videoOnly(req, file, cb) {
  const allowed = ["video/mp4", "video/webm", "video/quicktime"];
  if (allowed.includes(file.mimetype)) cb(null, true);
  else cb(new Error("Sirf mp4, webm ya mov video upload ho sakti hai"));
}

// Aik video, zyada se zyada 50 MB. Video photo se bari hoti hai,
// is liye limit bhi bari rakhi hai.
const uploadVideo = multer({
  storage,
  fileFilter: videoOnly,
  limits: { fileSize: 50 * 1024 * 1024 },
});

module.exports = { upload, uploadVideo };
