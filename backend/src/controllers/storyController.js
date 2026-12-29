const Story = require("../models/Story");
const Message = require("../models/Message");
const createNotification = require("../utils/createNotification");
const { emitToUser } = require("../socket");
const { deleteFromCloudinary } = require("../config/cloudinary");

// POST /api/stories
// Nayi story banata hai. Photo ka URL pehle /api/upload se aata hai.
// Story 24 ghantay baad khud expire ho jati hai (expiresAt model mein hai).
async function createStory(req, res) {
  try {
    const { image, caption, imagePublicId } = req.body;
    if (!image) {
      return res.status(400).json({ success: false, message: "Story ki photo zaroori hai" });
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
    return res.status(201).json({ success: true, message: "Story lag gayi", story: fullStory });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// GET /api/stories
// Stories ki feed: meri aur jinhein main follow karta hoon unki zinda stories,
// har user ki stories aik group mein. Expire ho chuki stories nahi aati.
// Frontend har group ka aik ring dikhata hai, click par viewer khulta hai.
async function getStoriesFeed(req, res) {
  try {
    const userIds = [req.user._id, ...req.user.following];
    const stories = await Story.find({
      user: { $in: userIds },
      expiresAt: { $gt: new Date() },
    })
      .populate("user", "username fullName profilePic isVerified")
      .sort({ createdAt: 1 });

    // Stories ko user ke hisaab se group karo.
    const groupsByUser = {};
    for (const story of stories) {
      const userId = String(story.user._id);
      if (!groupsByUser[userId]) {
        groupsByUser[userId] = { user: story.user, stories: [], hasUnseen: false };
      }
      groupsByUser[userId].stories.push(story);
      // Aik bhi story na dekhi ho to ring rang-daar rahega, sab dekh li to gray.
      const seen = story.viewers.some((id) => String(id) === String(req.user._id));
      if (!seen && userId !== String(req.user._id)) groupsByUser[userId].hasUnseen = true;
    }

    // Apna group sab se pehle, baaki uske baad.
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
// Story dekhi gayi: viewers mein mera naam likh do aur story walay ko live batao.
async function viewStory(req, res) {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ success: false, message: "Story nahi mili" });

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
// Story like/unlike karta hai, story walay ko notification jati hai.
async function toggleStoryLike(req, res) {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ success: false, message: "Story nahi mili" });

    const alreadyLiked = story.likes.some((id) => String(id) === String(req.user._id));
    if (alreadyLiked) {
      story.likes = story.likes.filter((id) => String(id) !== String(req.user._id));
    } else {
      story.likes.push(req.user._id);
      await createNotification(story.user, req.user._id, "story_like", null, "ne tumhari story like ki");
    }
    await story.save();
    return res.json({ success: true, liked: !alreadyLiked, likes: story.likes.length });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// POST /api/stories/:id/reply
// Story ka reply seedha message ban kar story walay ki chat mein jata hai,
// saath story ki photo bhi taake usay pata chale kis story ka reply hai.
async function replyToStory(req, res) {
  try {
    const { text } = req.body;
    if (!text) return res.status(400).json({ success: false, message: "Reply likhna zaroori hai" });

    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ success: false, message: "Story nahi mili" });

    const message = await Message.create({
      sender: req.user._id,
      receiver: story.user,
      text,
      storyImage: story.image,
    });
    // Story walay ko message live mil jaye.
    emitToUser(story.user, "newMessage", message);
    return res.status(201).json({ success: true, message: "Reply bhej diya", data: message });
  } catch (error) {
    return res.status(500).json({ success: false, message: "Server error: " + error.message });
  }
}

// DELETE /api/stories/:id
// Apni story delete karta hai, doosre ki nahi ho sakti.
async function deleteStory(req, res) {
  try {
    const story = await Story.findById(req.params.id);
    if (!story) return res.status(404).json({ success: false, message: "Story nahi mili" });
    if (String(story.user) !== String(req.user._id)) {
      return res.status(403).json({ success: false, message: "Yeh story tumhari nahi hai" });
    }
    await deleteFromCloudinary(story.imagePublicId, "image");
    await story.deleteOne();
    return res.json({ success: true, message: "Story delete ho gayi" });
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
