const mongoose = require("mongoose");
const Post = require("../models/Post");
const User = require("../models/User");
const createNotification = require("../utils/createNotification");
const { deleteFromCloudinary } = require("../config/cloudinary");

// This helper joins basic user info to the post,
// so the frontend doesn't have to look up the username and photo separately.
// For list endpoints (feed) comments can be skipped and counted separately.
function withUser(query, { populateComments = true } = {}) {
  let q = query.populate("user", "username fullName profilePic isVerified");
  if (populateComments) {
    q = q.populate("comments.user", "username fullName profilePic");
  }
  return q.sort({ createdAt: -1, _id: -1 }).lean();
}

// Cursor pagination helpers: the cursor stores the last post's createdAt + _id,
// so the next page starts exactly after that post even when timestamps repeat.
function parseLimit(value, fallback = 10, max = 30) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < 1) return fallback;
  return Math.min(Math.floor(number), max);
}

function encodeCursor(post) {
  const payload = JSON.stringify({ createdAt: post.createdAt, id: String(post._id) });
  return Buffer.from(payload).toString("base64url");
}

function decodeCursor(rawCursor) {
  try {
    const data = JSON.parse(Buffer.from(String(rawCursor), "base64url").toString("utf8"));
    if (!data || !data.createdAt || !mongoose.isValidObjectId(data.id)) return null;
    const createdAt = new Date(data.createdAt);
    if (Number.isNaN(createdAt.getTime())) return null;
    return { createdAt, id: new mongoose.Types.ObjectId(data.id) };
  } catch (error) {
    return null;
  }
}

function withCursor(filter, cursor) {
  if (!cursor) return filter;
  return {
    ...filter,
    $or: [
      { createdAt: { $lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
    ],
  };
}

// Fetches one extra post to know whether another page exists.
async function getPaginatedPosts({ req, filter, populateComments = true, excludeComments = false }) {
  const rawCursor = req.query.cursor;
  const cursor = rawCursor ? decodeCursor(rawCursor) : null;
  if (rawCursor && !cursor) return { error: "Invalid cursor" };

  const limit = parseLimit(req.query.limit, 10, 30);
  const query = Post.find(withCursor(filter, cursor)).limit(limit + 1);
  if (excludeComments) query.select("-comments");
  const posts = await withUser(query, { populateComments });

  const hasMore = posts.length > limit;
  const pagePosts = hasMore ? posts.slice(0, limit) : posts;
  const nextCursor =
    hasMore && pagePosts.length > 0 ? encodeCursor(pagePosts[pagePosts.length - 1]) : null;

  return { posts: pagePosts, hasMore, nextCursor };
}

// Feed posts don't need full comment text until the detail modal is opened.
// This adds commentsCount separately without loading comment contents.
async function addCommentCounts(posts) {
  if (!posts.length) return posts;
  const ids = posts.map((post) => post._id);
  const counts = await Post.aggregate([
    { $match: { _id: { $in: ids } } },
    { $project: { commentsCount: { $size: { $ifNull: ["$comments", []] } } } },
  ]);
  const countById = new Map(counts.map((item) => [String(item._id), item.commentsCount]));
  return posts.map((post) => ({
    ...post,
    comments: [],
    commentsCount: countById.get(String(post._id)) || 0,
  }));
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

// GET /api/posts/feed?limit=10&cursor=...
// Home feed: my posts and posts from people I follow, newest to oldest.
async function getFeed(req, res) {
  try {
    const userIds = [req.user._id, ...req.user.following];
    const page = await getPaginatedPosts({
      req,
      filter: { user: { $in: userIds }, type: "post" },
      populateComments: false,
      excludeComments: true,
    });
    if (page.error) {
      return res.status(400).json({ success: false, message: page.error });
    }

    // Comments are intentionally excluded from feed query; only their count is sent.
    const postsWithCounts = await addCommentCounts(page.posts);
    return res.json({
      success: true,
      posts: withSaved(postsWithCounts, req.user),
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/explore?limit=18&cursor=...
// Explore page: everyone's posts and reels, so new people and new content are found.
// Hovering over a reel tile plays a video preview.
async function getExplore(req, res) {
  try {
    const page = await getPaginatedPosts({
      req,
      filter: {},
      populateComments: false,
      excludeComments: true,
    });
    if (page.error) {
      return res.status(400).json({ success: false, message: page.error });
    }

    const posts = withSaved(await addCommentCounts(page.posts), req.user);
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
      commentsCount: post.commentsCount || 0,
      saved: post.saved,
      createdAt: post.createdAt,
    }));
    return res.json({
      success: true,
      posts: leanPosts,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/reels?limit=10&cursor=...
// Reels page: only reels with an actual video. Old photo-only reels
// (empty video) don't appear here, otherwise the player would look blank.
async function getReels(req, res) {
  try {
    const page = await getPaginatedPosts({
      req,
      filter: { type: "reel", video: { $exists: true, $nin: ["", null] } },
    });
    if (page.error) {
      return res.status(400).json({ success: false, message: page.error });
    }

    const reels = withSaved(page.posts, req.user);
    return res.json({
      success: true,
      posts: reels,
      nextCursor: page.nextCursor,
      hasMore: page.hasMore,
    });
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
