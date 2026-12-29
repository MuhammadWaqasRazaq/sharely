const mongoose = require("mongoose");

// Message model: aik message kis ne kis ko bheja aur kya bheja.
// Conversation alag se nahi banayi, do users ke messages mila kar chat ban jati hai.
// Ab message mein photo (image), reactions aur delete ki halat bhi save hoti hai.
const reactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    emoji: { type: String, required: true },
  },
  { _id: false }
);

const messageSchema = new mongoose.Schema(
  {
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    receiver: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    // Text khaali ho sakta hai agar sirf photo bheji ho, is liye required nahi.
    text: { type: String, default: "", trim: true },
    // Photo message ke liye upload ki hui photo ka URL, warna khaali.
    image: { type: String, default: "" },
    // Story reply ho to story ki photo bhi saath dikhane ke liye.
    storyImage: { type: String, default: "" },
    reactions: [reactionSchema],
    isRead: { type: Boolean, default: false },
    // Delete karne par document khatam nahi hota, sirf text/photo chhup jata hai
    // aur chat mein "This message was deleted" dikhta hai, bilkul WhatsApp ki tarah.
    isDeleted: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
