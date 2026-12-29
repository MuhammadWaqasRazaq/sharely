// Socket.io wala hissa: yahi real-time ka dil hai.
// REST API mein frontend poochta hai "kuch naya hai?" aur backend jawab deta hai.
// Socket mein connection khula rehta hai, to backend khud foran khabar bhej sakta hai:
// naya message, typing, online/offline, notification, story dekhi gayi.
//
// Har user ka apna "room" hai jiska naam uski user ID hai. Kisi aik user ko
// khabar bhejni ho to uske room mein emit kar do, uske saare open tabs ko mil jayegi.

const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Message = require("./models/Message");
const Story = require("./models/Story");

// io yahan rakha hai taake doosri files (notification helper waghera)
// emitToUser() se kisi user ko live khabar bhej saken.
let io = null;

// Kaun kaun online hai: userId -> uske khulay sockets ki tadaad.
// Tadaad is liye, kyunke aik user ke 2 tabs bhi khulay ho sakte hain.
const onlineUsers = new Map();

// Kisi aik user ko live event bhejna. User offline ho to kuch nahi hota,
// data database mein pehle se save hota hai, woh baad mein REST se le lega.
function emitToUser(userId, eventName, data) {
  if (io && userId) io.to(String(userId)).emit(eventName, data);
}

// Yeh user abhi online hai ya nahi.
function isUserOnline(userId) {
  return onlineUsers.has(String(userId));
}

// Saare online users ki IDs ki list (frontend online dot dikhane ke liye).
function getOnlineUserIds() {
  return Array.from(onlineUsers.keys());
}

// Cookie wale header se login token nikaalta hai.
// Browser socket ke saath wahi httpOnly cookie bhejta hai jo login par mili thi.
function tokenFromCookie(cookieHeader) {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [name, ...rest] = part.trim().split("=");
    if (name === "token") return decodeURIComponent(rest.join("="));
  }
  return null;
}

// Socket server shuru karta hai aur saare real-time events sambhalta hai.
// server.js isay http server de kar aik dafa bulata hai.
function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
  });

  // Har naye socket se pehle pehchan check: token sahi hai to hi andar aane do.
  // Yeh bilkul protect middleware jaisa kaam hai, bas socket ke liye.
  io.use(async (socket, next) => {
    try {
      const token = tokenFromCookie(socket.handshake.headers.cookie);
      if (!token) return next(new Error("Pehle login karo"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select("-password");
      if (!user || user.isBlocked) return next(new Error("User nahi mila ya block hai"));
      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Token ghalat ya expire ho gaya hai"));
    }
  });

  // Jab koi user connect hota hai to yeh chalta hai.
  io.on("connection", (socket) => {
    const myId = String(socket.user._id);

    // Apne room mein shamil ho jao aur online list mein naam likhwa lo.
    socket.join(myId);
    onlineUsers.set(myId, (onlineUsers.get(myId) || 0) + 1);

    // Mujhe batao abhi kaun kaun online hai, aur sab ko batao main aa gaya hoon.
    socket.emit("onlineUsers", getOnlineUserIds());
    socket.broadcast.emit("userOnline", myId);

    // Message bhejna: pehle database mein save, phir receiver ko live bhej do,
    // aur bhejne walay ko ack (tasdeeq) wapis do ke message save ho gaya.
    socket.on("sendMessage", async (data, ack) => {
      try {
        const { receiverId, text, image, storyImage } = data || {};
        if (!receiverId || (!text && !image)) {
          if (ack) ack({ success: false, message: "Message ya photo zaroori hai" });
          return;
        }
        const receiver = await User.findById(receiverId);
        if (!receiver) {
          if (ack) ack({ success: false, message: "User nahi mila" });
          return;
        }
        const message = await Message.create({
          sender: socket.user._id,
          receiver: receiver._id,
          text: text || "",
          image: image || "",
          storyImage: storyImage || "",
        });
        // Receiver ki screen par message foran aa jayega, refresh ki zaroorat nahi.
        emitToUser(receiver._id, "newMessage", message);
        if (ack) ack({ success: true, message });
      } catch (error) {
        if (ack) ack({ success: false, message: "Server error: " + error.message });
      }
    });

    // Typing: jab main likh raha hoon to doosre ko "typing..." dikhao.
    socket.on("typing", (receiverId) => {
      emitToUser(receiverId, "typing", myId);
    });

    // Likhna band kar diya to "typing..." hata do.
    socket.on("stopTyping", (receiverId) => {
      emitToUser(receiverId, "stopTyping", myId);
    });

    // Message seen: receiver ne chat parh li, sender ko neelay tick ke liye batao.
    socket.on("messageSeen", async (otherUserId) => {
      await Message.updateMany(
        { sender: otherUserId, receiver: socket.user._id, isRead: false },
        { isRead: true }
      );
      emitToUser(otherUserId, "messageSeen", myId);
    });

    // Story dekhi gayi: viewers mein naam likho aur story walay ko live batao.
    socket.on("storyViewed", async (storyId) => {
      try {
        const story = await Story.findById(storyId);
        if (!story) return;
        if (!story.viewers.some((id) => String(id) === myId)) {
          story.viewers.push(socket.user._id);
          await story.save();
        }
        emitToUser(story.user, "storyViewed", {
          storyId: String(story._id),
          viewerId: myId,
          viewers: story.viewers.length,
        });
      } catch (error) {
        // Story na mile to khamoshi theek hai, yeh sirf live khabar hai.
      }
    });

    // Disconnect: tab band ho gaya. Agar koi tab baaki nahi to offline batao.
    socket.on("disconnect", () => {
      const count = (onlineUsers.get(myId) || 1) - 1;
      if (count <= 0) {
        onlineUsers.delete(myId);
        socket.broadcast.emit("userOffline", myId);
      } else {
        onlineUsers.set(myId, count);
      }
    });
  });

  return io;
}

module.exports = { initSocket, emitToUser, isUserOnline, getOnlineUserIds };
