const express = require("express");
const { upload, uploadVideo } = require("../middleware/uploadMiddleware");
const { uploadImage, uploadVideoFile } = require("../controllers/uploadController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// Multer ki ghalti (ghalat file type ya file boht bari) ko saaf JSON
// message mein badalne wala chota helper, warna Express HTML error deta hai.
function handleUpload(multerMiddleware) {
  return (req, res, next) => {
    multerMiddleware(req, res, (error) => {
      if (error) {
        const message =
          error.code === "LIMIT_FILE_SIZE"
            ? "File boht bari hai, limit se choti file bhejo"
            : error.message;
        return res.status(400).json({ success: false, message });
      }
      next();
    });
  };
}

// Photo sirf login user upload kar sakta hai.
// upload.single("image") ka matlab hai: form mein "image" naam ki aik file aayegi.
router.post("/", protect, handleUpload(upload.single("image")), uploadImage);

// Reel ki video: form mein "video" naam ki file, mp4/webm/mov, zyada se zyada 50 MB.
router.post("/video", protect, handleUpload(uploadVideo.single("video")), uploadVideoFile);

module.exports = router;
