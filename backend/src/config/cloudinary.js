// Cloudinary config: photos aur videos internet par rakhne ki service.
// Asli website par files server ke folder mein nahi rakhi jatin, kyunke
// server restart honay par woh ur sakti hain. Cloudinary par file mehfooz
// rehti hai aur uska link (secure_url) har jagah chalta hai.
//
// Credentials backend/.env mein hote hain, code mein kabhi nahi:
//   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
// Yeh cloudinary.com par free account banane se Dashboard par milte hain.
// Agar teeno na hon to app puranay local tareeqay (backend/uploads) par
// chalti rehti hai, taake bina credentials bhi seekhna/test ho sake.

const { v2: cloudinary } = require("cloudinary");

// Yeh function batata hai ke .env mein teeno Cloudinary values hain ya nahi.
function isCloudinaryConfigured() {
  return Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );
}

// Agar credentials hain to Cloudinary ko woh de do.
if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
    secure: true,
  });
}

// Server start honay par console mein saaf batao ke konsa mode chal raha hai.
function logStorageMode() {
  if (isCloudinaryConfigured()) {
    console.log("Storage: Cloudinary ON (photos/videos will be uploaded to cloudinary.com )");
  } else {
    console.log(
      "Storage: LOCAL mode (Cloudinary credentials .env mein nahi hain, files backend/uploads mein jayengi)"
    );
  }
}

// Memory mein pari file (buffer) ko Cloudinary par upload karta hai.
// folder: "sharely/images" ya "sharely/videos"
// resourceType: photo ke liye "image", reel ke liye "video"
// Wapis secure_url aur public_id milta hai. public_id delete ke kaam aata hai.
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

// Cloudinary se file delete karta hai, maslan post delete honay par.
// publicId khaali ho ya Cloudinary off ho to kuch nahi karta.
async function deleteFromCloudinary(publicId, resourceType) {
  if (!publicId || !isCloudinaryConfigured()) return;
  try {
    await cloudinary.uploader.destroy(publicId, {
      resource_type: resourceType || "image",
    });
  } catch (error) {
    // Delete fail ho jaye to post delete phir bhi ho jana chahiye,
    // is liye ghalti sirf console mein dikhate hain.
    console.log("Cloudinary delete nahi hua:", error.message);
  }
}

module.exports = {
  cloudinary,
  isCloudinaryConfigured,
  logStorageMode,
  uploadBufferToCloudinary,
  deleteFromCloudinary,
};
