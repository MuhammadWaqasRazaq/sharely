const Notification = require("../models/Notification");
const User = require("../models/User");
const { emitToUser } = require("../socket");

// This small helper creates a notification so that the same code doesn't have to be
// rewritten in every controller. It does not send a notification when a user likes
// their own post, because notifying yourself is pointless.
// Along with saving to the database, it also sends it live via socket,
// so the other user's badge and toast appear immediately without a refresh.
async function createNotification(userId, fromUserId, type, postId, text) {
  if (String(userId) === String(fromUserId)) return null;
  const notification = await Notification.create({
    user: userId,
    fromUser: fromUserId,
    type,
    post: postId || null,
    text: text || "",
  });

  // Attach the sender's basic information for the live payload.
  const fromUser = await User.findById(fromUserId).select("username fullName profilePic");
  emitToUser(userId, "newNotification", {
    _id: notification._id,
    type,
    text: notification.text,
    post: postId || null,
    fromUser,
    createdAt: notification.createdAt,
  });
  return notification;
}

module.exports = createNotification;
