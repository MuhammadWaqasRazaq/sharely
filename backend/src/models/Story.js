const mongoose = require("mongoose");

// Story model: a 24-hour photo story.
// expiresAt is the time when the story expires. When the feed is fetched,
// only stories whose expiresAt has not yet passed are returned, so old
// stories disappear automatically without needing a separate delete.
const storySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    image: { type: String, required: true },
    // Cloudinary identifier; used to delete the file there when the story is deleted.
    imagePublicId: { type: String, default: "" },
    caption: { type: String, default: "", trim: true },
    // IDs of users who have viewed the story. Used to gray out the ring.
    viewers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // IDs of users who liked the story.
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    expiresAt: {
      type: Date,
      // Default: 24 hours from now.
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  {
    timestamps: true,
    // Cloudinary public id is internal; the frontend never needs it.
    toJSON: {
      transform: (doc, ret) => {
        delete ret.imagePublicId;
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Story = mongoose.model("Story", storySchema);

module.exports = Story;
