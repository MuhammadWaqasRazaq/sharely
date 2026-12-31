const Post = require("../models/Post");
const User = require("../models/User");
const createNotification = require("../utils/createNotification");
const { deleteFromCloudinary } = require("../config/cloudinary");

// This helper joins basic user info to the post,
// so the frontend doesn't have to look up the username and photo separately.
function withUser(query) {
  return query
    .populate("user", "username fullName profilePic isVerified")
    .populate("comments.user", "username fullName profilePic")
    .sort({ createdAt: -1 })
    .lean();
}

// Adds `saved: true/false` to posts based on the logged-in user's savedPosts,
// so the Save button stays filled after a refresh/navigation.
function withSaved(posts, currentUser) {
  const savedIds = new Set((currentUser.savedPosts || []).map((id) => String(id)));
  if (Array.isArray(posts)) {
    return posts.map((post) => ({ ...post, saved: savedIds.has(String(post._id)) }));
  }
  return posts ? { ...posts, saved: savedIds.has(String(posts._id)) } : posts;
}

// POST /api/posts
// Creates a new post or reel.
// For a photo post imageUrl is required; for a reel, video is required.
// A reel's thumbnail is optional; if absent, imageUrl becomes the thumbnail.
async function createPost(req, res) {
  try {
    const { imageUrl, video, thumbnail, duration, caption, location, type, imagePublicId, videoPublicId } = req.body;
    const isReel = type === "reel";

    if (isReel && !video) {
      return res.status(400).json({ success: false, message: "Video is required for a reel" });
    }
    if (!isReel && !imageUrl) {
      return res.status(400).json({ success: false, message: "Image URL is required" });
    }

    const post = await Post.create({
      user: req.user._id,
      type: isReel ? "reel" : "post",
      imageUrl: imageUrl || thumbnail || "",
      video: isReel ? video : "",
      thumbnail: isReel ? thumbnail || imageUrl || "" : "",
      duration: isReel ? Number(duration) || 0 : 0,
      imagePublicId: imagePublicId || "",
      videoPublicId: isReel ? videoPublicId || "" : "",
      caption: caption || "",
      location: location || "",
    });
    const fullPost = await withUser(Post.findById(post._id));
    return res
      .status(201)
      .json({ success: true, message: isReel ? "Reel created" : "Post created", post: fullPost });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/feed
// Home feed: my posts and posts from people I follow, newest to oldest.
async function getFeed(req, res) {
  try {
    const userIds = [req.user._id, ...req.user.following];
    const posts = await withUser(Post.find({ user: { $in: userIds }, type: "post" }));
    return res.json({ success: true, posts: withSaved(posts, req.user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/explore
// Explore page: everyone's posts and reels, so new people and new content are found.
// Hovering over a reel tile plays a video preview.
async function getExplore(req, res) {
  try {
    const posts = withSaved(await withUser(Post.find({})).limit(30), req.user);
    // Explore grid only shows the image/reel, user name, likes/views and
    // comment count, so full comment objects are not sent here.
    const leanPosts = posts.map((post) => ({
      _id: post._id,
      user: post.user,
      type: post.type,
      imageUrl: post.imageUrl,
      video: post.video,
      thumbnail: post.thumbnail,
      caption: post.caption,
      location: post.location,
      views: post.views,
      likes: post.likes,
      shares: post.shares,
      comments: post.comments.map((comment) => comment._id),
      saved: post.saved,
      createdAt: post.createdAt,
    }));
    return res.json({ success: true, posts: leanPosts });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/reels
// Reels page: only reels with an actual video. Old photo-only reels
// (empty video) don't appear here, otherwise the player would look blank.
async function getReels(req, res) {
  try {
    const reels = withSaved(
      await withUser(
        Post.find({ type: "reel", video: { $exists: true, $nin: ["", null] } })
      ).limit(30),
      req.user
    );
    return res.json({ success: true, posts: reels });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/:id
// Full detail of a single post, including comments.
async function getPostById(req, res) {
  try {
    const post = await withUser(Post.findById(req.params.id));
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    return res.json({ success: true, post: withSaved(post, req.user) });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/like
// Likes or unlikes: if already liked then unlike, otherwise like.
async function toggleLike(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });

    const alreadyLiked = post.likes.some((id) => String(id) === String(req.user._id));
    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => String(id) !== String(req.user._id));
    } else {
      post.likes.push(req.user._id);
      await createNotification(post.user, req.user._id, "like", post._id, "liked your post");
    }
    await post.save();
    return res.json({ success: true, liked: !alreadyLiked, likes: post.likes.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/save
// Adds or removes the post from your saved list.
async function toggleSave(req, res) {
  try {
    const me = await User.findById(req.user._id);
    const alreadySaved = me.savedPosts.some((id) => String(id) === req.params.id);
    if (alreadySaved) {
      me.savedPosts = me.savedPosts.filter((id) => String(id) !== req.params.id);
    } else {
      me.savedPosts.push(req.params.id);
    }
    await me.save();
    return res.json({ success: true, saved: !alreadySaved });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/comments
// Writes a comment on the post and sends a notification to the post owner.
async function addComment(req, res) {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, message: "Comment text is required" });

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    if (!req.user) return res.status(401).json({ success: false, message: "Unauthorized" });

    post.comments.push({ user: req.user._id, text });
    await post.save();
    await createNotification(post.user, req.user._id, "comment", post._id, "commented on your post");

    const fullPost = await withUser(Post.findById(post._id));
    return res.status(201).json({ success: true, message: "Comment added", post: fullPost });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/share
// Increments the count when a post is shared. Sharing means copying the link
// or sending the post to a friend in a message; both use this.
async function sharePost(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    post.shares = (post.shares || 0) + 1;
    await post.save();
    return res.json({ success: true, shares: post.shares });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/comments/:commentId/like
// Likes or unlikes a comment, a toggle just like post like.
async function toggleCommentLike(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ success: false, message: "Comment not found" });

    const alreadyLiked = comment.likes.some((id) => String(id) === String(req.user._id));
    if (alreadyLiked) {
      comment.likes = comment.likes.filter((id) => String(id) !== String(req.user._id));
    } else {
      comment.likes.push(req.user._id);
    }
    await post.save();
    return res.json({ success: true, liked: !alreadyLiked, likes: comment.likes.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/posts/:id/comments/:commentId
// Deletes your own comment. The post owner can also remove any comment on their post.
async function deleteComment(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });

    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ success: false, message: "Comment not found" });

    const isCommentOwner = String(comment.user) === String(req.user._id);
    const isPostOwner = String(post.user) === String(req.user._id);
    if (!isCommentOwner && !isPostOwner) {
      return res.status(403).json({ success: false, message: "This comment is not yours" });
    }

    post.comments = post.comments.filter((c) => String(c._id) !== req.params.commentId);
    await post.save();
    return res.json({ success: true, message: "Comment deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/share
// Increments the count when a post is shared. Sharing means copying the link
// or sending the post to a friend in a message; both use this.
async function sharePost(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    post.shares = (post.shares || 0) + 1;
    await post.save();
    return res.json({ success: true, shares: post.shares });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/comments/:commentId/like
// Likes or unlikes a comment, a toggle just like post like.
async function toggleCommentLike(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ success: false, message: "Comment not found" });

    const alreadyLiked = comment.likes.some((id) => String(id) === String(req.user._id));
    if (alreadyLiked) {
      comment.likes = comment.likes.filter((id) => String(id) !== String(req.user._id));
    } else {
      comment.likes.push(req.user._id);
    }
    await post.save();
    return res.json({ success: true, liked: !alreadyLiked, likes: comment.likes.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/view
// Increments views when a reel is viewed.
// The frontend calls this once each time a reel comes on screen.
async function viewPost(req, res) {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    return res.json({ success: true, views: post.views });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/posts/:id
// Deletes your own post; someone else's post cannot be deleted.
async function deletePost(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post not found" });
    if (String(post.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "This post is not yours" });
    }
    // Also delete the photo/video stored on Cloudinary.
    await deleteFromCloudinary(post.imagePublicId, "image");
    await deleteFromCloudinary(post.videoPublicId, "video");
    await post.deleteOne();
    return res.json({ success: true, message: "Post deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = {
  createPost,
  getFeed,
  getExplore,
  getReels,
  getPostById,
  toggleLike,
  toggleSave,
  addComment,
  deleteComment,
  sharePost,
  toggleCommentLike,
  viewPost,
  deletePost,
};
