const express = require("express");
const { upload, uploadVideo } = require("../middleware/uploadMiddleware");
const { uploadImage, uploadVideoFile } = require("../controllers/uploadController");
const { protect } = require("../middleware/authMiddleware");

const router = express.Router();

// A small helper that turns a Multer error (wrong file type or file too large)
// into a clean JSON message, otherwise Express returns an HTML error.
function handleUpload(multerMiddleware) {
  return (req, res, next) => {
    multerMiddleware(req, res, (error) => {
      if (error) {
        const message =
          error.code === "LIMIT_FILE_SIZE"
            ? "File is too large, please upload a smaller file"
            : error.message;
        return res.status(400).json({ success: false, message });
      }
      next();
    });
  };
}

// Only a logged-in user can upload a photo.
// upload.single("image") means the form will contain one file named "image".

/**
 * @openapi
 * /upload:
 *   post:
 *     tags: [Upload]
 *     summary: Upload a photo (Cloudinary or local /uploads)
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
 *         description: Photo uploaded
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

// Reel video: a file named "video" in the form, mp4/webm/mov, max 50 MB.

/**
 * @openapi
 * /upload/video:
 *   post:
 *     tags: [Upload]
 *     summary: Upload a reel video (mp4/webm/mov, max 50 MB)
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
 *         description: Video uploaded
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
