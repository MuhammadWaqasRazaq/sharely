const User = require("../models/User");
const Post = require("../models/Post");
const createNotification = require("../utils/createNotification");

// Minimal user info needed to render user cards (search, suggestions, lists).
function publicUser(user) {
  return {
    _id: user._id,
    fullName: user.fullName,
    username: user.username,
    profilePic: user.profilePic,
    isVerified: user.isVerified,
  };
}

// Full profile info needed by the profile page. Email, savedPosts and role
// are intentionally not included because the profile page doesn't use them.
function profileUser(user) {
  return {
    _id: user._id,
    fullName: user.fullName,
    username: user.username,
    profilePic: user.profilePic,
    bio: user.bio,
    website: user.website,
    isPrivate: user.isPrivate,
    isVerified: user.isVerified,
    followers: user.followers,
    following: user.following,
  };
}

// GET /api/users/suggested
// Returns users for the right panel that I am not currently following.
async function getSuggestedUsers(req, res) {
  try {
    const users = await User.find({
      _id: { $ne: req.user._id, $nin: req.user.following },
      isBlocked: false,
    })
      .select("username fullName profilePic isVerified")
      .limit(5);
    return res.json({ success: true, users: users.map(publicUser) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/users/search?q=name
// Searches users by name or username, for the Explore page search.
async function searchUsers(req, res) {
  try {
    const query = req.query.q || "";
    const users = await User.find({
      $or: [
        { username: { $regex: query, $options: "i" } }, // i means case-insensitive // regex is used for partial matches
        { fullName: { $regex: query, $options: "i" } },
      ],
      isBlocked: false,
    })
      .select("username fullName profilePic isVerified")
      .limit(20);
    return res.json({ success: true, users: users.map(publicUser) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/users/:username
// Returns a user's profile and their posts.
async function getUserProfile(req, res) {
  try {
    const user = await User.findOne({ username: req.params.username }).select(
      "username fullName profilePic bio website isPrivate isVerified followers following"
    );
    if (!user) {
      return res.status(404).json({ success: false, message: "User not found" });
    }
    const posts = await Post.find({ user: user._id }).sort({ createdAt: -1 });
    return res.json({ success: true, user: profileUser(user), posts });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// PUT /api/users/profile
// Edits your own profile: name, bio, website, photo, private on/off.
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
    return res.json({ success: true, message: "Profile updated", user: profileUser(user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/users/:id/follow
// Follows someone. If the account is private, instead of following,
// a request is sent, which that user can accept or delete.
async function followUser(req, res) {
  try {
    if (String(req.user._id) === req.params.id) {
      return res.status(400).json({ success: false, message: "You cannot follow yourself" });
    }
    const target = await User.findById(req.params.id);
    const me = await User.findById(req.user._id);
    if (!target) return res.status(404).json({ success: false, message: "User not found" });
    if (me.following.includes(target._id)) {
      return res.status(400).json({ success: false, message: "You are already following" });
    }

    if (target.isPrivate) {
      if (!target.followRequests.includes(me._id)) {
        target.followRequests.push(me._id);
        await target.save();
        await createNotification(target._id, me._id, "follow_request", null, "sent you a follow request");
      }
      return res.json({ success: true, message: "Follow request sent", requested: true });
    }

    me.following.push(target._id);
    target.followers.push(me._id);
    await me.save();
    await target.save();
    await createNotification(target._id, me._id, "follow", null, "followed you");
    return res.json({ success: true, message: "Followed", following: true });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/users/:id/unfollow
// Ends the follow; the name is removed from both lists.
async function unfollowUser(req, res) {
  try {
    const target = await User.findById(req.params.id);
    const me = await User.findById(req.user._id);
    if (!target) return res.status(404).json({ success: false, message: "User not found" });

    me.following = me.following.filter((id) => String(id) !== String(target._id));
    target.followers = target.followers.filter((id) => String(id) !== String(me._id));
    target.followRequests = target.followRequests.filter((id) => String(id) !== String(me._id));
    await me.save();
    await target.save();
    return res.json({ success: true, message: "Unfollowed", following: false });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/users/:username/followers and /following
// Both lists come from the same function; the type tells which list is wanted.
async function getFollowList(req, res) {
  try {
    const user = await User.findOne({ username: req.params.username })
      .populate("followers", "username fullName profilePic isVerified")
      .populate("following", "username fullName profilePic isVerified");
    if (!user) return res.status(404).json({ success: false, message: "User not found" });
    const list = req.params.type === "followers" ? user.followers : user.following;
    return res.json({ success: true, users: list });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/users/saved
// Posts and reels the logged-in user has saved (bookmarked).
async function getSavedPosts(req, res) {
  try {
    const me = await User.findById(req.user._id).select("savedPosts");
    const posts = await Post.find({ _id: { $in: me.savedPosts } })
      .populate("user", "username fullName profilePic isVerified")
      .populate("comments.user", "username fullName profilePic")
      .sort({ createdAt: -1 })
      .lean();
    return res.json({
      success: true,
      posts: posts.map((post) => ({ ...post, saved: true })),
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/users/follow-requests/:id/accept
// Accepts a follow request from a private account; that person then becomes a follower.
async function acceptFollowRequest(req, res) {
  try {
    const me = await User.findById(req.user._id);
    const requester = await User.findById(req.params.id);
    if (!requester) return res.status(404).json({ success: false, message: "User not found" });

    me.followRequests = me.followRequests.filter((id) => String(id) !== String(requester._id));
    if (!me.followers.includes(requester._id)) me.followers.push(requester._id);
    if (!requester.following.includes(me._id)) requester.following.push(me._id);
    await me.save();
    await requester.save();
    await createNotification(requester._id, me._id, "follow", null, "accepted your follow request");
    return res.json({ success: true, message: "Request accepted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/users/follow-requests/:id
// Deletes the follow request; the person does not become a follower.
async function deleteFollowRequest(req, res) {
  try {
    const me = await User.findById(req.user._id);
    me.followRequests = me.followRequests.filter((id) => String(id) !== req.params.id);
    await me.save();
    return res.json({ success: true, message: "Request deleted" });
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
  getSavedPosts,
  acceptFollowRequest,
  deleteFollowRequest,
};
