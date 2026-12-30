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

/**
 * @openapi
 * /upload:
 *   post:
 *     tags: [Upload]
 *     summary: Photo upload karein (Cloudinary ya local /uploads)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [image]
 *             properties:
 *               image:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Photo upload ho gayi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 url: { type: string, example: "/uploads/123-photo.jpg" }
 *                 publicId: { type: string, example: "sharely/images/abc123" }
 *                 storage: { type: string, enum: [local, cloudinary] }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/", protect, handleUpload(upload.single("image")), uploadImage);

// Reel ki video: form mein "video" naam ki file, mp4/webm/mov, zyada se zyada 50 MB.

/**
 * @openapi
 * /upload/video:
 *   post:
 *     tags: [Upload]
 *     summary: Reel ki video upload karein (mp4/webm/mov, max 50 MB)
 *     requestBody:
 *       required: true
 *       content:
 *         multipart/form-data:
 *           schema:
 *             type: object
 *             required: [video]
 *             properties:
 *               video:
 *                 type: string
 *                 format: binary
 *     responses:
 *       201:
 *         description: Video upload ho gayi
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 success: { type: boolean, example: true }
 *                 message: { type: string }
 *                 url: { type: string, example: "/uploads/123-reel.mp4" }
 *                 publicId: { type: string, example: "sharely/videos/abc123" }
 *                 storage: { type: string, enum: [local, cloudinary] }
 *                 size: { type: integer, example: 1048576 }
 *       400: { $ref: "#/components/responses/ValidationError" }
 *       401: { $ref: "#/components/responses/Unauthorized" }
 *       500: { $ref: "#/components/responses/ServerError" }
 */
router.post("/video", protect, handleUpload(uploadVideo.single("video")), uploadVideoFile);

module.exports = router;
