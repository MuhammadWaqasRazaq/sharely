import axios from "axios";

// Backend ka URL: local dev mein khali rehta hai (vite proxy /api ko backend
// par bhejta hai). Deploy par VITE_API_URL set karo, jaise https://api.onrender.com
const apiOrigin = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

// Yeh aik hi jagah hai jahan se frontend backend se baat karta hai.
// withCredentials ka matlab hai: login wali cookie har request ke saath jayegi.
const api = axios.create({
  baseURL: apiOrigin ? `${apiOrigin}/api` : "/api",
  withCredentials: true,
});

export default api;
