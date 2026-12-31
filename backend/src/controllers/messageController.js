const Message = require("../models/Message");
const User = require("../models/User");
const { emitToUser, isUserOnline } = require("../socket");

// Small helper that decides how the last message looks in the chat list.
// If it's a photo, show "Photo"; if deleted, show that same text.
function lastMessagePreview(message) {
  if (message.isDeleted) return "This message was deleted";
  if (message.image && !message.text) return "Photo";
  return message.text;
}

// GET /api/messages/conversations
// List of people you've talked to, each with their last message,
// unread count, and online status (for the green dot).
async function getConversations(req, res) {
  try {
    const myId = String(req.user._id);
    const messages = await Message.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    }).sort({ createdAt: -1 });

    // Keep only the newest message for each other user.
    const latestByUser = {};
    const unreadByUser = {};
    for (const message of messages) {
      const otherId = String(message.sender) === myId ? String(message.receiver) : String(message.sender);
      if (!latestByUser[otherId]) latestByUser[otherId] = message;
      if (String(message.receiver) === myId && !message.isRead && !message.isDeleted) {
        unreadByUser[otherId] = (unreadByUser[otherId] || 0) + 1;
      }
    }

    const users = await User.find({ _id: { $in: Object.keys(latestByUser) } })
      .select("username fullName profilePic isVerified");
    const conversations = users
      .map((user) => ({
        user,
        lastMessage: lastMessagePreview(latestByUser[String(user._id)]),
        lastMessageAt: latestByUser[String(user._id)].createdAt,
        unread: unreadByUser[String(user._id)] || 0,
        isOnline: isUserOnline(user._id),
      }))
      // Newest chat at the top.
      .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
    return res.json({ success: true, conversations });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/messages/:userId
// Full chat with a user in oldest-to-newest order,
// and marks their sent messages as read.
// Also notifies the sender over socket that they've been seen (blue tick).
async function getMessages(req, res) {
  try {
    const messages = await Message.find({
      $or: [
        { sender: req.user._id, receiver: req.params.userId },
        { sender: req.params.userId, receiver: req.user._id },
      ],
    }).sort({ createdAt: 1 });

    await Message.updateMany(
      { sender: req.params.userId, receiver: req.user._id, isRead: false },
      { isRead: true }
    );
    emitToUser(req.params.userId, "messageSeen", String(req.user._id));
    return res.json({ success: true, messages });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/messages/:userId
// Sends a new message to a user, text or photo or both.
// This is the REST path; the real chat goes over socket, but if the socket
// is down the frontend sends through this API instead (fallback).
// After saving, the receiver also gets it live over socket.
async function sendMessage(req, res) {
  try {
    const { text, image } = req.body;
    if (!text && !image) {
      return res.status(400).json({ success: false, message: "Message or photo is required" });
    }

    const receiver = await User.findById(req.params.userId);
    if (!receiver) return res.status(404).json({ success: false, message: "User not found" });

    const message = await Message.create({
      sender: req.user._id,
      receiver: receiver._id,
      text: text || "",
      image: image || "",
    });
    emitToUser(receiver._id, "newMessage", message);
    return res.status(201).json({ success: true, message });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/messages/:userId/seen
// Marks all messages from this user as seen and notifies them live.
async function markSeen(req, res) {
  try {
    await Message.updateMany(
      { sender: req.params.userId, receiver: req.user._id, isRead: false },
      { isRead: true }
    );
    emitToUser(req.params.userId, "messageSeen", String(req.user._id));
    return res.json({ success: true, message: "Marked as seen" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/messages/message/:id
// Deletes a message you sent. The document remains but the
// text/photo is hidden, and both chats show "deleted".
// Also notifies the other user live so their screen updates.
async function deleteMessage(req, res) {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ success: false, message: "Message not found" });
    if (String(message.sender) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "You can only delete your own message" });
    }
    message.isDeleted = true;
    message.text = "";
    message.image = "";
    await message.save();
    emitToUser(message.receiver, "messageDeleted", String(message._id));
    return res.json({ success: true, message: "Message deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/messages/message/:id/react
// Adds or removes an emoji reaction on a message (same emoji again = removed).
// The other user is notified live so the reaction shows up immediately.
async function reactToMessage(req, res) {
  try {
    const { emoji } = req.body;
    if (!emoji) return res.status(400).json({ success: false, message: "Emoji is required" });

    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ success: false, message: "Message not found" });

    const myReaction = message.reactions.find(
      (reaction) => String(reaction.user) === String(req.user._id)
    );
    if (myReaction && myReaction.emoji === emoji) {
      // Same emoji pressed again, remove the reaction.
      message.reactions = message.reactions.filter(
        (reaction) => String(reaction.user) !== String(req.user._id)
      );
    } else if (myReaction) {
      myReaction.emoji = emoji;
    } else {
      message.reactions.push({ user: req.user._id, emoji });
    }
    await message.save();

    const otherId =
      String(message.sender) === String(req.user._id) ? message.receiver : message.sender;
    emitToUser(otherId, "messageReaction", {
      messageId: String(message._id),
      reactions: message.reactions,
    });
    return res.json({ success: true, reactions: message.reactions });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = {
  getConversations,
  getMessages,
  sendMessage,
  markSeen,
  deleteMessage,
  reactToMessage,
};
