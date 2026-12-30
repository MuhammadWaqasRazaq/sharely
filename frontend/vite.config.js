import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

// Vite ki setting: React + Tailwind chalana, aur /api wali requests backend
// (port 5000) ko bhejna. Is proxy ki wajah se frontend mein lamba backend URL
// likhne ki zaroorat nahi parti.
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    proxy: {
      "/api": "http://localhost:5000",
      "/uploads": "http://localhost:5000",
      // Socket.io ka connection bhi backend ko jata hai, ws: true real-time ke liye hai.
      "/socket.io": { target: "http://localhost:5000", ws: true },
    },
  },
});
