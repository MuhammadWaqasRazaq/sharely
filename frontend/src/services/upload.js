// Photo and video upload helper: sends the file to the backend and returns the URL.
// The backend decides whether the file goes to Cloudinary or a local folder;
// the frontend only gets the URL and publicId. publicId is saved with the
// post/story so that on delete the file is also removed from Cloudinary.

import api from "./api";

// Uploads a single photo and returns { url, publicId }.
export async function uploadImageWithId(file) {
  const formData = new FormData();
  formData.append("image", file);
  const response = await api.post("/upload", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
  return { url: response.data.url, publicId: response.data.publicId || "" };
}

// Use this one if you only need the URL; older pages use this.
export async function uploadImage(file) {
  const result = await uploadImageWithId(file);
  return result.url;
}

// Uploads the reel video. onProgress(percent) can be used to show upload
// progress; it's necessary because videos are large.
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
