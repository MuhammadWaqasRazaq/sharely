const mongoose = require("mongoose");

// Post model: both photo posts and reels live here.
// type indicates whether it is a regular post or a reel, which keeps the code simple.
// Comments are embedded inside the post instead of using a separate collection,
// because that is simpler to learn from: fetch a post and its comments come along.
const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true },
    // IDs of users who liked the comment.
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["post", "reel"], default: "post" },
    // imageUrl for photo posts; video + thumbnail for reels.
    // For reels, imageUrl also stores the thumbnail so existing places
    // (profile grid, admin) can show a photo without changes.
    imageUrl: { type: String, default: "" },
    video: { type: String, default: "" },
    thumbnail: { type: String, default: "" },
    // How many times the reel was viewed and how many seconds long it is.
    views: { type: Number, default: 0 },
    // Cloudinary file identifier, used to also delete the file there
    // when the post is deleted. Empty in local mode.
    imagePublicId: { type: String, default: "" },
    videoPublicId: { type: String, default: "" },
    duration: { type: Number, default: 0 },
    caption: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // How many times the post has been shared (copying a link or sending it to someone).
    shares: { type: Number, default: 0 },
    comments: [commentSchema],
  },
  {
    timestamps: true,
    // Cloudinary public ids are internal; the frontend never needs them.
    toJSON: {
      transform: (doc, ret) => {
        delete ret.imagePublicId;
        delete ret.videoPublicId;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Pagination queries sort by createdAt + _id and filter feed posts by user/type.
postSchema.index({ createdAt: -1, _id: -1 });
postSchema.index({ user: 1, type: 1, createdAt: -1, _id: -1 });

// The model creates the "posts" collection in the database.
const Post = mongoose.model("Post", postSchema);

module.exports = Post;
