const Story = require("../models/Story");
const Message = require("../models/Message");
const createNotification = require("../utils/createNotification");
const { emitToUser } = require("../socket");
const { deleteFromCloudinary } = require("../config/cloudinary");

// POST /api/stories
// Creates a new story. The photo URL first comes from /api/upload.
// A story expires by itself after 24 hours (expiresAt is in the model).
async function createStory(req, res) {
  try {
    const { image, caption, imagePublicId } = req.body;
    if (!image) {
      return res.status(400).json({ success: false, message: "A photo is required for a story" });
    }
    const story = await Story.create({
      user: req.user._id,
      image,
      imagePublicId: imagePublicId || "",
      caption: caption || "",
    });
    const fullStory = await Story.findById(story._id).populate(
      "user",
      "username fullName profilePic isVerified"
    );
    return res.status(201).json({ success: true, message: "Story posted", story: fullStory });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/stories
// Stories feed: live stories from me and people I follow,
// each user's stories in one group. Expired stories don't appear.
// The frontend shows one ring per group; clicking opens the viewer.
async function getStoriesFeed(req, res) {
  try {
    const userIds = [req.user._id, ...req.user.following];
    const stories = await Story.find({
      user: { $in: userIds },
      expiresAt: { $gt: new Date() },
    })
      .populate("user", "username fullName profilePic isVerified")
      .sort({ createdAt: 1 });

    // Group stories by user.
    const groupsByUser = {};
    for (const story of stories) {
      const userId = String(story.user._id);
      if (!groupsByUser[userId]) {
        groupsByUser[userId] = { user: story.user, stories: [], hasUnseen: false };
      }
      groupsByUser[userId].stories.push(story);
      // If even one story is unseen the ring stays colored; if all are seen it turns gray.
      const seen = story.viewers.some((id) => String(id) === String(req.user._id));
      if (!seen && userId !== String(req.user._id)) groupsByUser[userId].hasUnseen = true;
    }

    // Own group first, the rest after.
    const groups = Object.values(groupsByUser).sort((a, b) => {
      if (String(a.user._id) === String(req.user._id)) return -1;
      if (String(b.user._id) === String(req.user._id)) return 1;
      return 0;
    });
    return res.json({ success: true, groups });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/stories/:id/view
// Story viewed: add my name to viewers and tell the story owner live.
async function viewStory(req, res) {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ success: false, message: "Story not found" });

    if (!story.viewers.some((id) => String(id) === String(req.user._id))) {
      story.viewers.push(req.user._id);
      await story.save();
    }
    emitToUser(story.user, "storyViewed", {
      storyId: String(story._id),
      viewerId: String(req.user._id),
      viewers: story.viewers.length,
    });
    return res.json({ success: true, viewers: story.viewers.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/stories/:id/like
// Likes/unlikes the story; the story owner gets a notification.
async function toggleStoryLike(req, res) {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ success: false, message: "Story not found" });

    const alreadyLiked = story.likes.some((id) => String(id) === String(req.user._id));
    if (alreadyLiked) {
      story.likes = story.likes.filter((id) => String(id) !== String(req.user._id));
    } else {
      story.likes.push(req.user._id);
      await createNotification(story.user, req.user._id, "story_like", null, "liked your story");
    }
    await story.save();
    return res.json({ success: true, liked: !alreadyLiked, likes: story.likes.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/stories/:id/reply
// A story reply becomes a direct message in the story owner's chat,
// along with the story photo so they know which story the reply is for.
async function replyToStory(req, res) {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, message: "Reply text is required" });

    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ success: false, message: "Story not found" });

    const message = await Message.create({
      sender: req.user._id,
      receiver: story.user,
      text,
      storyImage: story.image,
    });
    // The story owner receives the message live.
    emitToUser(story.user, "newMessage", message);
    return res.status(201).json({ success: true, message: "Reply sent", data: message });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/stories/:id
// Deletes your own story; someone else's cannot be deleted.
async function deleteStory(req, res) {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ success: false, message: "Story not found" });
    if (String(story.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "This story is not yours" });
    }
    await deleteFromCloudinary(story.imagePublicId, "image");
    await story.deleteOne();
    return res.json({ success: true, message: "Story deleted" });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

module.exports = {
  createStory,
  getStoriesFeed,
  viewStory,
  toggleStoryLike,
  replyToStory,
  deleteStory,
};
