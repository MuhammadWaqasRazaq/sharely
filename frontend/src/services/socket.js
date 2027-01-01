// Socket.io client: keeps an open connection with the backend,
// so new messages, typing, online dot and notifications
// appear on screen immediately without a refresh.
// The login cookie is sent along (withCredentials), and the backend uses it
// to identify which user this socket belongs to.

import { io } from "socket.io-client";

// Backend URL: empty in local dev (vite proxy forwards /socket.io),
// on deploy set VITE_API_URL (the same URL that api.js uses).
const socketOrigin = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

// There is only one socket in the whole app, so it is kept here.
let socket = null;

// Connect the socket on login. If already connected, return the same one.
export function connectSocket() {
  if (socket && socket.connected) return socket;
  socket = io(socketOrigin || "/", {
    withCredentials: true,
    // Try websocket first, fall back to polling if it doesn't work.
    transports: ["websocket", "polling"],
  });
  return socket;
}

// Close the socket on logout, otherwise the backend will consider you online.
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// Return the socket that is currently running (or null if there isn't one).
export function getSocket() {
  return socket;
}
