import axios from "axios";

// Backend URL: stays empty in local dev (vite proxy sends /api to the backend).
// On deploy, set VITE_API_URL, e.g. https://api.onrender.com
const apiOrigin = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

// This is the single place through which the frontend talks to the backend.
// withCredentials means: the login cookie is sent with every request.
const api = axios.create({
  baseURL: apiOrigin ? `${apiOrigin}/api` : "/api",
  withCredentials: true,
});

export default api;
