const Message = require("../models/Message");
const User = require("../models/User");
const { emitToUser, isUserOnline } = require("../socket");

// Chat list mein aakhri message kaisa dikhega, yeh chota helper banata hai.
// Photo ho to "Photo", delete ho to wohi likha aata hai.
function lastMessagePreview(message) {
  if (message.isDeleted) return "This message was deleted";
  if (message.image && !message.text) return "Photo";
  return message.text;
}

// GET /api/messages/conversations
// Jin logon se baat hui hai unki list, har aik ka aakhri message,
// unread count aur online hai ya nahi (green dot ke liye).
async function getConversations(req, res) {
  try {
    const myId = String(req.user._id);
    const messages = await Message.find({
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    }).sort({ createdAt: -1 });

    // Har doosre user ke liye sirf sab se naya message rakho.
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
      // Sab se nayi chat sab se upar.
      .sort((a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt));
    return res.json({ success: true, conversations });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/messages/:userId
// Aik user ke saath poori chat purane se naye order mein,
// aur uske bheje messages parhe hue (read) mark kar deta hai.
// Sender ko socket se bata bhi deta hai ke seen ho gaya (neelay tick).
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
// Kisi user ko naya message bhejta hai, text ya photo ya dono.
// Yeh REST wala rasta hai; asal chat socket se jati hai, lekin socket
// band ho to frontend isi API se bhej deta hai (fallback).
// Save honay ke baad receiver ko socket se live bhi mil jata hai.
async function sendMessage(req, res) {
  try {
    const { text, image } = req.body;
    if (!text && !image) {
      return res.status(400).json({ success: false, message: "Message ya photo zaroori hai" });
    }

    const receiver = await User.findById(req.params.userId);
    if (!receiver) return res.status(404).json({ success: false, message: "User nahi mila" });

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
// Is user ke saare messages seen mark karta hai aur usay live bata deta hai.
async function markSeen(req, res) {
  try {
    await Message.updateMany(
      { sender: req.params.userId, receiver: req.user._id, isRead: false },
      { isRead: true }
    );
    emitToUser(req.params.userId, "messageSeen", String(req.user._id));
    return res.json({ success: true, message: "Seen mark ho gaya" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/messages/message/:id
// Apna bheja message delete karta hai. Document rehta hai lekin
// text/photo chhup jata hai, dono ki chat mein "deleted" dikhta hai.
// Doosre user ko live bhi bata deta hai taake uski screen badal jaye.
async function deleteMessage(req, res) {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ success: false, message: "Message nahi mila" });
    if (String(message.sender) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Sirf apna message delete kar sakte ho" });
    }
    message.isDeleted = true;
    message.text = "";
    message.image = "";
    await message.save();
    emitToUser(message.receiver, "messageDeleted", String(message._id));
    return res.json({ success: true, message: "Message delete ho gaya" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/messages/message/:id/react
// Message par emoji reaction lagata ya hatata hai (wahi emoji dobara = hat gaya).
// Doosre user ko live khabar jati hai taake reaction foran dikhe.
async function reactToMessage(req, res) {
  try {
    const { emoji } = req.body;
    if (!emoji) return res.status(400).json({ success: false, message: "Emoji zaroori hai" });

    const message = await Message.findById(req.params.id);
    if (!message) return res.status(404).json({ success: false, message: "Message nahi mila" });

    const myReaction = message.reactions.find(
      (reaction) => String(reaction.user) === String(req.user._id)
    );
    if (myReaction && myReaction.emoji === emoji) {
      // Wahi emoji dobara dabaya, reaction hata do.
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
