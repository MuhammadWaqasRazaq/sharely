// Demo data banane ki script. Yeh khud nahi chalti, haath se chalani parti hai:
//   cd backend && npm run seed
// Is se demo users, posts, reels, messages aur aik report ban jati hai,
// taake website khaali na lage. Password sab ka: demo1234
// Admin demo account: admin@sharely.app / demo1234

const bcrypt = require("bcryptjs");
require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Post = require("./models/Post");
const Message = require("./models/Message");
const Notification = require("./models/Notification");
const Report = require("./models/Report");
const Story = require("./models/Story");

// Yeh function aik demo user banata hai, agar pehle se hai to wahi wapis deta hai.
async function makeUser(data, hashedPassword) {
  let user = await User.findOne({ email: data.email });
  if (!user) {
    user = await User.create({ ...data, password: hashedPassword });
    console.log("User bana:", user.username);
  }
  return user;
}

// Yeh main function saara demo data banata hai.
async function seedData() {
  await connectDB();
  const hashedPassword = await bcrypt.hash("demo1234", 10);

  const admin = await makeUser(
    {
      fullName: "Sharely Admin",
      username: "admin",
      email: "admin@sharely.app",
      role: "admin",
      isVerified: true,
      profilePic: "/images/image_1.jpg",
      bio: "Sharely ki team",
    },
    hashedPassword,
  );
  const maya = await makeUser(
    {
      fullName: "Maya Lin",
      username: "maya.lin",
      email: "maya@sharely.app",
      isVerified: true,
      profilePic: "/images/image_1.jpg",
      bio: "Visual designer & film photographer. Chasing morning light.",
      website: "mayalin.design",
    },
    hashedPassword,
  );
  const noah = await makeUser(
    {
      fullName: "Noah Brooks",
      username: "noah.frames",
      email: "noah@sharely.app",
      isVerified: true,
      profilePic: "/images/image_2.jpg",
      bio: "Travel & street photographer, Kyoto to Big Sur.",
      website: "noahframes.studio",
    },
    hashedPassword,
  );
  const elena = await makeUser(
    {
      fullName: "Elena Studio",
      username: "elena.studio",
      email: "elena@sharely.app",
      profilePic: "/images/image_8.jpg",
      bio: "Coffee, coastlines aur quiet architecture.",
    },
    hashedPassword,
  );
  const lucas = await makeUser(
    {
      fullName: "Lucas Chen",
      username: "lucas.chen",
      email: "lucas@sharely.app",
      profilePic: "/images/image_4.jpg",
      bio: "Ocean lover",
    },
    hashedPassword,
  );

  // Follow rishtay: maya noah aur elena ko follow karti hai, waghera.
  maya.following = [noah._id, elena._id];
  noah.followers = [maya._id, elena._id, lucas._id];
  elena.followers = [maya._id];
  elena.following = [noah._id];
  lucas.following = [noah._id];
  await Promise.all([maya.save(), noah.save(), elena.save(), lucas.save()]);

  // Demo posts aur reels, agar pehle se posts hain to dobara nahi banata.
  const postCount = await Post.countDocuments();
  if (postCount === 0) {
    await Post.create([
      {
        user: noah._id,
        type: "post",
        imageUrl: "/images/image_3.jpg",
        location: "Arashiyama, Kyoto",
        caption:
          "Caught the lanterns flickering on right after a warm evening shower in Kyoto. Nothing beats wet cobblestones at dusk.",
        likes: [maya._id, elena._id],
        comments: [{ user: maya._id, text: "Yeh photo kamaal hai!" }],
      },
      {
        user: elena._id,
        type: "post",
        imageUrl: "/images/image_4.jpg",
        location: "Big Sur, California",
        caption: "Golden hour over the cliffs never gets old.",
        likes: [maya._id],
      },
      {
        user: maya._id,
        type: "post",
        imageUrl: "/images/image_8.jpg",
        location: "Studio Cafe",
        caption: "Morning espresso and sketchbook time.",
        likes: [noah._id, lucas._id],
      },
      {
        user: noah._id,
        type: "reel",
        imageUrl: "/images/image_5.jpg",
        thumbnail: "/images/image_5.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        duration: 15,
        views: 1240,
        location: "Rainy Streets",
        caption: "City lights in the rain.",
        likes: [maya._id],
      },
      {
        user: lucas._id,
        type: "reel",
        imageUrl: "/images/image_4.jpg",
        thumbnail: "/images/image_4.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        duration: 15,
        views: 860,
        location: "Big Sur",
        caption: "Waves doing their thing.",
        likes: [],
      },
      {
        user: elena._id,
        type: "reel",
        imageUrl: "/images/image_8.jpg",
        thumbnail: "/images/image_8.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        duration: 60,
        views: 2310,
        location: "Studio Cafe",
        caption: "Coffee aur dost, best combo.",
        likes: [maya._id, noah._id],
      },
      {
        user: maya._id,
        type: "post",
        imageUrl: "/images/image_7.jpg",
        location: "Home Studio",
        caption: "Sunlit corners are my favourite.",
        likes: [elena._id],
      },
    ]);
    console.log("Demo posts aur reels ban gayi");
  }

  // Agar purana seed chal chuka tha (photo wali reels) aur asal video
  // reels abhi nahi hain, to sirf demo video reels add kar do.
  const videoReelCount = await Post.countDocuments({
    type: "reel",
    video: { $exists: true, $nin: ["", null] },
  });
  if (postCount > 0 && videoReelCount === 0) {
    await Post.create([
      {
        user: noah._id,
        type: "reel",
        imageUrl: "/images/image_5.jpg",
        thumbnail: "/images/image_5.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        duration: 15,
        views: 1240,
        location: "Rainy Streets",
        caption: "City lights in the rain.",
        likes: [maya._id],
      },
      {
        user: lucas._id,
        type: "reel",
        imageUrl: "/images/image_4.jpg",
        thumbnail: "/images/image_4.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        duration: 15,
        views: 860,
        location: "Big Sur",
        caption: "Waves doing their thing.",
        likes: [],
      },
      {
        user: elena._id,
        type: "reel",
        imageUrl: "/images/image_8.jpg",
        thumbnail: "/images/image_8.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        duration: 60,
        views: 2310,
        location: "Studio Cafe",
        caption: "Coffee aur dost, best combo.",
        likes: [maya._id, noah._id],
      },
    ]);
    console.log("Demo video reels ban gayi");
  }

  // Demo messages aur notifications.
  const messageCount = await Message.countDocuments();
  if (messageCount === 0) {
    await Message.create([
      {
        sender: elena._id,
        receiver: maya._id,
        text: "Maya, tumhari Kyoto wali post boht achi thi!",
      },
      {
        sender: maya._id,
        receiver: elena._id,
        text: "Thank you Elena, tumhari Big Sur wali bhi kamaal hai",
        isRead: true,
      },
      {
        sender: noah._id,
        receiver: maya._id,
        text: "Next shoot kab plan karen?",
      },
    ]);
    await Notification.create([
      {
        user: maya._id,
        fromUser: noah._id,
        type: "follow",
        text: "ne tumhein follow kiya",
      },
      {
        user: maya._id,
        fromUser: elena._id,
        type: "like",
        text: "ne tumhari post like ki",
      },
    ]);
    await Report.create({
      reporter: lucas._id,
      reportedUser: elena._id,
      reason: "Demo report: spam comment ki shikayat",
    });
    console.log("Demo messages, notifications aur report ban gayi");
  }

  // Demo stories: 24 ghantay wali, taake home par rings aur viewer chale.
  // Agar zinda stories pehle se hain to dobara nahi banata.
  const storyCount = await Story.countDocuments({
    expiresAt: { $gt: new Date() },
  });
  if (storyCount === 0) {
    await Story.create([
      {
        user: noah._id,
        image: "/images/image_3.jpg",
        caption: "Kyoto ki shaam",
      },
      {
        user: noah._id,
        image: "/images/image_5.jpg",
        caption: "Barish wali galiyan",
      },
      {
        user: elena._id,
        image: "/images/image_4.jpg",
        caption: "Big Sur golden hour",
      },
      { user: lucas._id, image: "/images/image_6.jpg", caption: "Museum day" },
      {
        user: maya._id,
        image: "/images/image_8.jpg",
        caption: "Subah ki coffee",
      },
    ]);
    console.log("Demo stories ban gayi");
  }

  console.log("Seed mukammal. Admin login: admin@sharely.app / demo1234");
  await mongoose.disconnect();
}

// Script chalane wala hissa, ghalti aaye to saaf bata deta hai.
seedData().catch((error) => {
  console.log("Seed error:", error.message);
  process.exit(1);
});
