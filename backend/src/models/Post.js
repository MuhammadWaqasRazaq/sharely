const mongoose = require("mongoose");

// Post model: photo post aur reel dono isi mein hain.
// type bata deta hai ke yeh aam post hai ya reel, is se code simple rehta hai.
// Comments alag collection ki bajaye post ke andar rakhe hain (embedded),
// kyunke seekhne ke liye yeh asaan hai: post lao, comments saath mil jate hain.
const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true, trim: true },
    // Comment par like karne walon ki IDs.
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: ["post", "reel"], default: "post" },
    // Photo post ke liye imageUrl, reel ke liye video + thumbnail.
    // Reel mein imageUrl mein bhi thumbnail hi rakha jata hai taake purani
    // jaghen (profile grid, admin) bina change ke photo dikha saken.
    imageUrl: { type: String, default: "" },
    video: { type: String, default: "" },
    thumbnail: { type: String, default: "" },
    // Reel kitni dafa dekhi gayi aur kitne seconds ki hai.
    views: { type: Number, default: 0 },
    // Cloudinary par file ki pehchan, post delete honay par wahan se
    // bhi delete karne ke kaam aati hai. Local mode mein khaali rehti hai.
    imagePublicId: { type: String, default: "" },
    videoPublicId: { type: String, default: "" },
    duration: { type: Number, default: 0 },
    caption: { type: String, default: "", trim: true },
    location: { type: String, default: "", trim: true },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // Kitni dafa post share hui hai (link copy ya kisi ko bhejna).
    shares: { type: Number, default: 0 },
    comments: [commentSchema],
  },
  { timestamps: true }
);

// Model ka matlab hai: database mein "posts" collection banegi.
const Post = mongoose.model("Post", postSchema);

module.exports = Post;
