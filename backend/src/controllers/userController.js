const User = require("../models/User");
const Post = require("../models/Post");
const createNotification = require("../utils/createNotification");

// Yeh helper user ki safe maloomat chunta hai, password kabhi bahar nahi jata.
function safeUser(user) {
  return {
    _id: user._id,
    fullName: user.fullName,
    username: user.username,
    email: user.email,
    profilePic: user.profilePic,
    bio: user.bio,
    website: user.website,
    isPrivate: user.isPrivate,
    isVerified: user.isVerified,
    role: user.role,
    followers: user.followers,
    following: user.following,
    savedPosts: user.savedPosts,
  };
}

// GET /api/users/suggested
// Right panel ke liye woh users deta hai jinhein main abhi follow nahi karta.
async function getSuggestedUsers(req, res) {
  try {
    const users = await User.find({
      _id: { $ne: req.user._id, $nin: req.user.following },
      isBlocked: false,
    })
      .select("-password")
      .limit(5);
    return res.json({ success: true, users: users.map(safeUser) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/users/search?q=naam
// Naam ya username se users dhoondta hai, Explore page ki search ke liye.
async function searchUsers(req, res) {
  try {
    const query = req.query.q || "";
    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: "i" } },
        { fullName: { $regex: query, $options: "i" } },
      ],
      isBlocked: false,
    })
      .select("-password")
      .limit(20);
    return res.json({ success: true, users: users.map(safeUser) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/users/:username
// Kisi user ki profile aur uski posts deta hai.
async function getUserProfile(req, res) {
  try {
    const user = await User.findOne({ username: req.params.username }).select("-password");
    if (!user) {
      return res.status(404).json({ success: false, message: "User nahi mila" });
    }
    const posts = await Post.find({ user: user._id })
      .populate("user", "username fullName profilePic")
      .sort({ createdAt: -1 });
    return res.json({ success: true, user: safeUser(user), posts });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/users/profile
// Apni profile edit karta hai: naam, bio, website, photo, private on/off.
async function editProfile(req, res) {
  try {
    const { fullName, bio, website, profilePic, isPrivate } = req.body;
    const user = await User.findById(req.user._id);

    if (fullName !== undefined) user.fullName = fullName;
    if (bio !== undefined) user.bio = bio;
    if (website !== undefined) user.website = website;
    if (profilePic !== undefined) user.profilePic = profilePic;
    if (isPrivate !== undefined) user.isPrivate = isPrivate;

    await user.save();
    return res.json({ success: true, message: "Profile update ho gayi", user: safeUser(user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/users/:id/follow
// Kisi ko follow karta hai. Agar account private hai to follow ki bajaye
// request jati hai, jo woh user accept ya delete kar sakta hai.
async function followUser(req, res) {
  try {
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ success: false, message: "Khud ko follow nahi kar sakte" });
    }
    const target = await User.findById(req.params.id);
    const me = await User.findById(req.user._id);
    if (!target) return res.status(404).json({ success: false, message: "User nahi mila" });
    if (me.following.includes(target._id)) {
      return res.status(400).json({ success: false, message: "Pehle se follow kar rahe ho" });
    }

    if (target.isPrivate) {
      if (!target.followRequests.includes(me._id)) {
        target.followRequests.push(me._id);
        await target.save();
        await createNotification(target._id, me._id, "follow_request", null, "ne tumhein follow request bheji");
      }
      return res.json({ success: true, message: "Follow request bhej di", requested: true });
    }

    me.following.push(target._id);
    target.followers.push(me._id);
    await me.save();
    await target.save();
    await createNotification(target._id, me._id, "follow", null, "ne tumhein follow kiya");
    return res.json({ success: true, message: "Follow kar liya", following: true });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/users/:id/unfollow
// Follow khatam karta hai, dono taraf ki lists se naam hat jata hai.
async function unfollowUser(req, res) {
  try {
    const target = await User.findById(req.params.id);
    const me = await User.findById(req.user._id);
    if (!target) return res.status(404).json({ success: false, message: "User nahi mila" });

    me.following = me.following.filter((id) => String(id) !== String(target._id));
    target.followers = target.followers.filter((id) => String(id) !== String(me._id));
    target.followRequests = target.followRequests.filter((id) => String(id) !== String(me._id));
    await me.save();
    await target.save();
    return res.json({ success: true, message: "Unfollow kar diya", following: false });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/users/:username/followers aur /following
// Dono lists aik hi function se aati hain, type bata deta hai kaun si list chahiye.
async function getFollowList(req, res) {
  try {
    const user = await User.findOne({ username: req.params.username })
      .populate("followers", "username fullName profilePic isVerified")
      .populate("following", "username fullName profilePic isVerified");
    if (!user) return res.status(404).json({ success: false, message: "User nahi mila" });
    const list = req.params.type === "followers" ? user.followers : user.following;
    return res.json({ success: true, users: list });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/users/follow-requests/:id/accept
// Private account wali follow request accept karta hai, phir woh follower ban jata hai.
async function acceptFollowRequest(req, res) {
  try {
    const me = await User.findById(req.user._id);
    const requester = await User.findById(req.params.id);
    if (!requester) return res.status(404).json({ success: false, message: "User nahi mila" });

    me.followRequests = me.followRequests.filter((id) => String(id) !== String(requester._id));
    if (!me.followers.includes(requester._id)) me.followers.push(requester._id);
    if (!requester.following.includes(me._id)) requester.following.push(me._id);
    await me.save();
    await requester.save();
    await createNotification(requester._id, me._id, "follow", null, "ne tumhari follow request accept ki");
    return res.json({ success: true, message: "Request accept ho gayi" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/users/follow-requests/:id
// Follow request delete kar deta hai, follower nahi banta.
async function deleteFollowRequest(req, res) {
  try {
    const me = await User.findById(req.user._id);
    me.followRequests = me.followRequests.filter((id) => String(id) !== req.params.id);
    await me.save();
    return res.json({ success: true, message: "Request delete ho gayi" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = {
  getSuggestedUsers,
  searchUsers,
  getUserProfile,
  editProfile,
  followUser,
  unfollowUser,
  getFollowList,
  acceptFollowRequest,
  deleteFollowRequest,
};
