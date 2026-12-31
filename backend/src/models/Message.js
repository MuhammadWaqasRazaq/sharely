const mongoose = require("mongoose");

// Message model: who sent what to whom.
// Conversations are not stored separately; combining two users' messages forms the chat.
// A message can also store a photo (image), reactions, and its deleted state.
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
    // Text can be empty when only a photo is sent, so it is not required.
    text: { type: String, default: "", trim: true },
    // URL of the uploaded photo for photo messages; empty otherwise.
    image: { type: String, default: "" },
    // For story replies, to show the story photo alongside the reply.
    storyImage: { type: String, default: "" },
    reactions: [reactionSchema],
    isRead: { type: Boolean, default: false },
    // Deleting does not remove the document; only the text/photo is hidden
    // and the chat shows "This message was deleted", just like WhatsApp.
    isDeleted: { type: Boolean, default: false },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

const Message = mongoose.model("Message", messageSchema);

module.exports = Message;
