// Socket.io client: backend ke saath khula connection rakhta hai,
// taake naya message, typing, online dot aur notification
// refresh ke baghair foran screen par aa jayen.
// Login wali cookie saath jati hai (withCredentials), backend usi se
// pehchanta hai ke yeh socket kis user ka hai.

import { io } from "socket.io-client";

// Poori app mein aik hi socket hoga, is liye yahan sambhal kar rakha hai.
let socket = null;

// Login honay par socket jodo. Pehle se juda ho to wahi wapis do.
export function connectSocket() {
  if (socket && socket.connected) return socket;
  socket = io("/", {
    withCredentials: true,
    // Pehle websocket try karo, na chale to polling par gir jao.
    transports: ["websocket", "polling"],
  });
  return socket;
}

// Logout par socket band kar do, warna backend tumhein online samjhega.
export function disconnectSocket() {
  if (socket) {
    socket.disconnect();
    socket = null;
  }
}

// Jo socket abhi chal raha hai woh do (na ho to null).
export function getSocket() {
  return socket;
}
