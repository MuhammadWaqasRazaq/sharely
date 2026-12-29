const mongoose = require("mongoose");

// Story model: 24 ghantay wali photo story.
// expiresAt mein woh time hai jab story khatam hogi. Feed mangne par
// sirf woh stories aati hain jinka expiresAt abhi guzra nahi, is liye
// purani story khud hi gayab ho jati hai, alag se delete karne ki zaroorat nahi.
const storySchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    image: { type: String, required: true },
    // Cloudinary wali pehchan, story delete par wahan se bhi delete hoti hai.
    imagePublicId: { type: String, default: "" },
    caption: { type: String, default: "", trim: true },
    // Kin logon ne story dekh li hai, unki IDs. Ring gray karne ke kaam aata hai.
    viewers: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    // Kin logon ne story like ki hai.
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    expiresAt: {
      type: Date,
      // Default: abhi se 24 ghantay baad.
      default: () => new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  },
  { timestamps: true }
);

const Story = mongoose.model("Story", storySchema);

module.exports = Story;
