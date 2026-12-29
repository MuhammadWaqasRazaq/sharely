// Photo aur video upload ka helper: file backend ko bhejta hai, URL wapis lata hai.
// Backend faisla karta hai file Cloudinary par jayegi ya local folder mein,
// frontend ko sirf URL aur publicId milta hai. publicId post/story ke saath
// save hota hai taake delete par Cloudinary se bhi file hat jaye.

import api from "./api";

// Aik photo upload karke { url, publicId } deta hai.
export async function uploadImageWithId(file) {
  const formData = new FormData();
  formData.append("image", file);
  const response = await api.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return { url: response.data.url, publicId: response.data.publicId || "" };
}

// Sirf URL chahiye ho to yeh wala, puranay pages isi ko istemal karte hain.
export async function uploadImage(file) {
  const result = await uploadImageWithId(file);
  return result.url;
}

// Reel ki video upload karta hai. onProgress(percent) se upload ki
// progress dikhai ja sakti hai, video bari hoti hai is liye zaroori hai.
export async function uploadVideo(file, onProgress) {
  const formData = new FormData();
  formData.append("video", file);
  const response = await api.post("/upload/video", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: (event) => {
      if (onProgress && event.total) {
        onProgress(Math.round((event.loaded * 100) / event.total));
      }
    },
  });
  return { url: response.data.url, publicId: response.data.publicId || "" };
}
