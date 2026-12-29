const Post = require("../models/Post");
const User = require("../models/User");
const createNotification = require("../utils/createNotification");
const { deleteFromCloudinary } = require("../config/cloudinary");

// Yeh helper post ke saath user ki basic maloomat jodta hai,
// taake frontend ko username aur photo alag se na dhoondna paray.
function withUser(query) {
  return query
    .populate("user", "username fullName profilePic isVerified")
    .populate("comments.user", "username fullName profilePic")
    .sort({ createdAt: -1 });
}

// POST /api/posts
// Nayi post ya reel banata hai.
// Photo post ke liye imageUrl zaroori hai, reel ke liye video zaroori hai.
// Reel ka thumbnail optional hai, na ho to imageUrl hi thumbnail ban jata hai.
async function createPost(req, res) {
  try {
    const { imageUrl, video, thumbnail, duration, caption, location, type, imagePublicId, videoPublicId } = req.body;
    const isReel = type === "reel";

    if (isReel && !video) {
      return res.status(400).json({ success: false, message: "Reel ke liye video zaroori hai" });
    }
    if (!isReel && !imageUrl) {
      return res.status(400).json({ success: false, message: "Image ka URL zaroori hai" });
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
      .json({ success: true, message: isReel ? "Reel ban gayi" : "Post ban gayi", post: fullPost });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/feed
// Home feed: meri aur jinhein main follow karta hoon, unki posts nayi se purani.
async function getFeed(req, res) {
  try {
    const userIds = [req.user._id, ...req.user.following];
    const posts = await withUser(Post.find({ user: { $in: userIds }, type: "post" }));
    return res.json({ success: true, posts });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/explore
// Explore page: sab ki posts aur reels, taake naye log aur naya content mile.
// Reel wali tile par hover karne se video preview chalta hai.
async function getExplore(req, res) {
  try {
    const posts = await withUser(Post.find({})).limit(30);
    return res.json({ success: true, posts });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/reels
// Reels page: sirf asal video wali reels. Purani photo wali reels
// (video khaali) yahan nahi aati, warna player khaali dikhega.
async function getReels(req, res) {
  try {
    const reels = await withUser(
      Post.find({ type: "reel", video: { $exists: true, $nin: ["", null] } })
    ).limit(30);
    return res.json({ success: true, posts: reels });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/posts/:id
// Aik post ki poori detail, comments samait.
async function getPostById(req, res) {
  try {
    const post = await withUser(Post.findById(req.params.id));
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });
    return res.json({ success: true, post });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/like
// Like lagata ya hatata hai: pehle se like hai to unlike, nahi hai to like.
async function toggleLike(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });

    const alreadyLiked = post.likes.some((id) => String(id) === String(req.user._id));
    if (alreadyLiked) {
      post.likes = post.likes.filter((id) => String(id) !== String(req.user._id));
    } else {
      post.likes.push(req.user._id);
      await createNotification(post.user, req.user._id, "like", post._id, "ne tumhari post like ki");
    }
    await post.save();
    return res.json({ success: true, liked: !alreadyLiked, likes: post.likes.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/save
// Post ko apni saved list mein dalta ya nikalta hai.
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
// Post par comment likhta hai aur post walay ko notification jati hai.
async function addComment(req, res) {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, message: "Comment likhna zaroori hai" });

    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });

    post.comments.push({ user: req.user._id, text });
    await post.save();
    await createNotification(post.user, req.user._id, "comment", post._id, "ne tumhari post par comment kiya");

    const fullPost = await withUser(Post.findById(post._id));
    return res.status(201).json({ success: true, message: "Comment ho gaya", post: fullPost });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/share
// Post share honay par count barhata hai. Share ka matlab hai link copy
// karna ya post kisi dost ko message mein bhejna, dono par yahi chalta hai.
async function sharePost(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });
    post.shares = (post.shares || 0) + 1;
    await post.save();
    return res.json({ success: true, shares: post.shares });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/comments/:commentId/like
// Comment par like lagata ya hatata hai, bilkul post like ki tarah toggle hai.
async function toggleCommentLike(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });
    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ success: false, message: "Comment nahi mila" });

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
// Apna comment delete karta hai. Post ka malik bhi apni post ka koi comment hata sakta hai.
async function deleteComment(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });

    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ success: false, message: "Comment nahi mila" });

    const isCommentOwner = String(comment.user) === String(req.user._id);
    const isPostOwner = String(post.user) === String(req.user._id);
    if (!isCommentOwner && !isPostOwner) {
      return res.status(403).json({ success: false, message: "Yeh comment tumhara nahi hai" });
    }

    post.comments = post.comments.filter((c) => String(c._id) !== req.params.commentId);
    await post.save();
    return res.json({ success: true, message: "Comment delete ho gaya" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/share
// Post share honay par count barhata hai. Share ka matlab hai link copy
// karna ya post kisi dost ko message mein bhejna, dono par yahi chalta hai.
async function sharePost(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });
    post.shares = (post.shares || 0) + 1;
    await post.save();
    return res.json({ success: true, shares: post.shares });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/posts/:id/comments/:commentId/like
// Comment par like lagata ya hatata hai, bilkul post like ki tarah toggle hai.
async function toggleCommentLike(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });
    const comment = post.comments.id(req.params.commentId);
    if (!comment) return res.status(404).json({ success: false, message: "Comment nahi mila" });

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
// Reel dekhi janay par views aik barhata hai.
// Frontend har reel ke screen par aane par aik dafa yeh call karta hai.
async function viewPost(req, res) {
  try {
    const post = await Post.findByIdAndUpdate(
      req.params.id,
      { $inc: { views: 1 } },
      { new: true }
    );
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });
    return res.json({ success: true, views: post.views });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/posts/:id
// Apni post delete karta hai, doosre ki post delete nahi ho sakti.
async function deletePost(req, res) {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) return res.status(404).json({ success: false, message: "Post nahi mili" });
    if (String(post.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Yeh post tumhari nahi hai" });
    }
    // Cloudinary par pari photo/video bhi saath delete karo.
    await deleteFromCloudinary(post.imagePublicId, "image");
    await deleteFromCloudinary(post.videoPublicId, "video");
    await post.deleteOne();
    return res.json({ success: true, message: "Post delete ho gayi" });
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
