const Notification = require("../models/Notification");
const User = require("../models/User");
const { emitToUser } = require("../socket");

// Yeh chota helper notification banata hai taake har controller mein
// aik hi code dobara na likhna paray. Apni hi post like karne par
// notification nahi bhejta, kyunke khud ko khabar dena fazool hai.
// Database mein save karne ke saath socket se live bhi bhej deta hai,
// taake doosre user ka badge aur toast foran aa jaye, refresh ke baghair.
async function createNotification(userId, fromUserId, type, postId, text) {
  if (String(userId) === String(fromUserId)) return null;
  const notification = await Notification.create({
    user: userId,
    fromUser: fromUserId,
    type,
    post: postId || null,
    text: text || "",
  });

  // Live bhejne ke liye bhejne walay ki basic maloomat saath jod do.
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
