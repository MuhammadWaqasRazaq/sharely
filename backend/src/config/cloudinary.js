// Cloudinary config: a service for storing photos and videos on the internet.
// In production, files are not kept in the server folder because they can
// be lost on server restart. With Cloudinary, the file stays safe and
// its link (secure_url) works everywhere.
//
// Credentials live in backend/.env, never in the code:
//   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
// You get these from the Dashboard after creating a free account at cloudinary.com.
// If all three are missing, the app keeps working with the older local
// approach (backend/uploads) so that learning/testing works without credentials.

const { v2: cloudinary } = require("cloudinary");

// This function reports whether all three Cloudinary values are present in .env.
function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

// If credentials are present, give them to Cloudinary.
if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// On server start, clearly log which mode is active in the console.
function logStorageMode() {
  if (isCloudinaryConfigured()) {
    console.log("Storage: Cloudinary ON (photos/videos will be uploaded to cloudinary.com )");
  } else {
    console.log(
      "Storage: LOCAL mode (Cloudinary credentials are not set in .env, files will be saved in backend/uploads)"
    );
  }
}

// Uploads an in-memory file (buffer) to Cloudinary.
// folder: "sharely/images" or "sharely/videos"
// resourceType: "image" for photos, "video" for reels
// Returns secure_url and public_id. public_id is used for deletion.
function uploadBufferToCloudinary(buffer, folder, resourceType) {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      { folder, resource_type: resourceType },
      (error, result) => {
        if (error) reject(error);
        else resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    stream.end(buffer);
  });
}

// Deletes a file from Cloudinary, for example when a post is deleted.
// If publicId is empty or Cloudinary is off, it does nothing.
async function deleteFromCloudinary(publicId, resourceType) {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType || "image",
    });
  } catch (error) {
    // Even if deletion fails, the post should still be deleted,
    // so the error is only logged to the console.
    console.log("Cloudinary delete failed:", error.message);
  }
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  logStorageMode,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
