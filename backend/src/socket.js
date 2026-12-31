// The Socket.io part: this is the heart of real-time.
// In the REST API, the frontend asks "is there anything new?" and the backend responds.
// With a socket, the connection stays open, so the backend can push updates immediately:
// new message, typing, online/offline, notification, story viewed.
//
// Each user has their own "room" named after their user ID. To send an update to a
// user, emit to their room, and all of their open tabs will receive it.

const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("./models/User");
const Message = require("./models/Message");
const Story = require("./models/Story");

// io is stored here so other files (like the notification helper)
// can send live updates to a user via emitToUser().
let io = null;

// Who is online: userId -> number of open sockets for that user.
// A count is used because a single user may have 2 tabs open.
const onlineUsers = new Map();

// Send a live event to a specific user. If the user is offline, nothing happens;
// the data is already saved in the database and they will fetch it via REST later.
function emitToUser(userId, eventName, data) {
  if (io && userId) io.to(String(userId)).emit(eventName, data);
}

// Whether this user is currently online.
function isUserOnline(userId) {
  return onlineUsers.has(String(userId));
}

// List of all online user IDs (so the frontend can show the online dot).
function getOnlineUserIds() {
  return Array.from(onlineUsers.keys());
}

// Extracts the login token from the cookie header.
// The browser sends the same httpOnly cookie with the socket that it received at login.
function tokenFromCookie(cookieHeader) {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const [name, ...rest] = part.trim().split("=");
    if (name === "token") return decodeURIComponent(rest.join("="));
  }
  return null;
}

// Extracts the token for a socket: the mobile app sends
// auth: { token } when connecting, while the browser sends the cookie.
function tokenFromHandshake(handshake) {
  const authToken = handshake.auth && handshake.auth.token;
  if (authToken) return authToken;
  const authHeader = handshake.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authHeader.slice(7).trim();
  }
  return tokenFromCookie(handshake.headers.cookie);
}

// Starts the socket server and handles all real-time events.
// server.js calls it once with the http server.
function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: { origin: process.env.CLIENT_URL, credentials: true },
  });

  // Before each new socket, check identity: only allow entry if the token is valid.
  // This works just like the protect middleware, but for sockets.
  io.use(async (socket, next) => {
    try {
      const token = tokenFromHandshake(socket.handshake);
      if (!token) return next(new Error("Please login first"));
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.userId).select("-password");
      if (!user || user.isBlocked) return next(new Error("User not found or blocked"));
      socket.user = user;
      next();
    } catch (error) {
      next(new Error("Token is invalid or expired"));
    }
  });

  // This runs when a user connects.
  io.on("connection", (socket) => {
    const myId = String(socket.user._id);

    // Join your own room and register yourself in the online list.
    socket.join(myId);
    onlineUsers.set(myId, (onlineUsers.get(myId) || 0) + 1);

    // Tell me who is online right now, and tell everyone that I have arrived.
    socket.emit("onlineUsers", getOnlineUserIds());
    socket.broadcast.emit("userOnline", myId);

    // Send message: first save to the database, then push live to the receiver,
    // and return an ack (confirmation) to the sender that the message was saved.
    socket.on("sendMessage", async (data, ack) => {
      try {
        const { receiverId, text, image, storyImage } = data || {};
        if (!receiverId || (!text && !image)) {
          if (ack) ack({ success: false, message: "Message or photo is required" });
          return;
        }
        const receiver = await User.findById(receiverId);
        if (!receiver) {
          if (ack) ack({ success: false, message: "User not found" });
          return;
        }
        const message = await Message.create({
          sender: socket.user._id,
          receiver: receiver._id,
          text: text || "",
          image: image || "",
          storyImage: storyImage || "",
        });
        // The message appears on the receiver's screen immediately, no refresh needed.
        emitToUser(receiver._id, "newMessage", message);
        if (ack) ack({ success: true, message });
      } catch (error) {
        if (ack) ack({ success: false, message: "Server error: " + error.message });
      }
    });

    // Typing: while I am typing, show "typing..." to the other user.
    socket.on("typing", (receiverId) => {
      emitToUser(receiverId, "typing", myId);
    });

    // When typing stops, remove the "typing..." indicator.
    socket.on("stopTyping", (receiverId) => {
      emitToUser(receiverId, "stopTyping", myId);
    });

    // Message seen: the receiver has read the chat; tell the sender for the blue tick.
    socket.on("messageSeen", async (otherUserId) => {
      await Message.updateMany(
        { sender: otherUserId, receiver: socket.user._id, isRead: false },
        { isRead: true }
      );
      emitToUser(otherUserId, "messageSeen", myId);
    });

    // Story viewed: add the name to viewers and notify the story owner live.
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
        // If the story is not found, staying silent is fine; this is only a live update.
      }
    });

    // Disconnect: a tab was closed. If no tabs remain, mark the user offline.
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
