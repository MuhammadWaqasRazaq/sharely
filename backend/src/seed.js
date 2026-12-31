// Script to create demo data. It does not run on its own; you must run it manually:
//   cd backend && npm run seed
// This creates demo users, posts, reels, messages, and a report
// so the website does not look empty. Password for all accounts: demo1234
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

// This function creates a demo user, or updates and returns the existing one.
async function makeUser(data, hashedPassword) {
  let user = await User.findOne({ email: data.email });
  if (!user) {
    user = await User.create({ ...data, password: hashedPassword });
    console.log("Created user:", user.username);
  } else {
    Object.assign(user, data);
    await user.save();
  }
  return user;
}

// This main function creates all the demo data.
async function seedData() {
  await connectDB();
  const hashedPassword = await bcrypt.hash("demo1234", 10);

  const admin = await makeUser(
    {
      fullName: "Ahmed Raza",
      username: "admin",
      email: "admin@sharely.app",
      role: "admin",
      isVerified: true,
      profilePic: "/images/image_1.jpg",
      bio: "The Sharely team",
    },
    hashedPassword,
  );
  const ayesha = await makeUser(
    {
      fullName: "Ayesha Khan",
      username: "ayesha.khan",
      email: "ayesha@sharely.app",
      isVerified: true,
      profilePic: "/images/image_1.jpg",
      bio: "Visual designer & film photographer. Chasing morning light.",
      website: "ayeshakhan.design",
    },
    hashedPassword,
  );
  const bilal = await makeUser(
    {
      fullName: "Bilal Ahmed",
      username: "bilal.ahmed",
      email: "bilal@sharely.app",
      isVerified: true,
      profilePic: "/images/image_2.jpg",
      bio: "Travel & street photographer, from Lahore to Hunza.",
      website: "bilalahmed.studio",
    },
    hashedPassword,
  );
  const fatima = await makeUser(
    {
      fullName: "Fatima Noor",
      username: "fatima.noor",
      email: "fatima@sharely.app",
      profilePic: "/images/image_8.jpg",
      bio: "Coffee, coastlines, and quiet architecture.",
    },
    hashedPassword,
  );
  const usman = await makeUser(
    {
      fullName: "Usman Ali",
      username: "usman.ali",
      email: "usman@sharely.app",
      profilePic: "/images/image_4.jpg",
      bio: "Ocean lover",
    },
    hashedPassword,
  );

  // Follow relationships: Ayesha follows Bilal and Fatima, and so on.
  ayesha.following = [bilal._id, fatima._id];
  bilal.followers = [ayesha._id, fatima._id, usman._id];
  fatima.followers = [ayesha._id];
  fatima.following = [bilal._id];
  usman.following = [bilal._id];
  await Promise.all([ayesha.save(), bilal.save(), fatima.save(), usman.save()]);

  // Remove content left behind by deleted demo accounts so orphaned posts
  // with no user don't show up in Explore/feed.
  const allUserIds = (await User.find({}).select("_id")).map((user) => user._id);
  await Post.deleteMany({ user: { $nin: allUserIds } });
  await Story.deleteMany({ user: { $nin: allUserIds } });
  await Message.deleteMany({
    $or: [{ sender: { $nin: allUserIds } }, { receiver: { $nin: allUserIds } }],
  });
  await Notification.deleteMany({
    $or: [{ user: { $nin: allUserIds } }, { fromUser: { $nin: allUserIds } }],
  });

  // Demo posts and reels: create them if the demo users don't have posts yet.
  const demoUserIds = [ayesha._id, bilal._id, fatima._id, usman._id];
  const postCount = await Post.countDocuments({ user: { $in: demoUserIds } });
  if (postCount === 0) {
    await Post.create([
      {
        user: bilal._id,
        type: "post",
        imageUrl: "/images/image_3.jpg",
        location: "Hunza Valley",
        caption:
          "Caught the lanterns flickering right after a warm evening shower in Hunza. Nothing beats wet cobblestones at dusk.",
        likes: [ayesha._id, fatima._id],
        comments: [{ user: ayesha._id, text: "This photo is amazing!" }],
      },
      {
        user: fatima._id,
        type: "post",
        imageUrl: "/images/image_4.jpg",
        location: "Clifton, Karachi",
        caption: "Golden hour over the coast never gets old.",
        likes: [ayesha._id],
      },
      {
        user: ayesha._id,
        type: "post",
        imageUrl: "/images/image_8.jpg",
        location: "Cafe Lahore",
        caption: "Morning chai and sketchbook time.",
        likes: [bilal._id, usman._id],
      },
      {
        user: bilal._id,
        type: "reel",
        imageUrl: "/images/image_5.jpg",
        thumbnail: "/images/image_5.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        duration: 15,
        views: 1240,
        location: "Rainy Streets of Lahore",
        caption: "City lights in the rain.",
        likes: [ayesha._id],
      },
      {
        user: usman._id,
        type: "reel",
        imageUrl: "/images/image_4.jpg",
        thumbnail: "/images/image_4.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        duration: 15,
        views: 860,
        location: "Karachi Coast",
        caption: "Waves doing their thing.",
        likes: [],
      },
      {
        user: fatima._id,
        type: "reel",
        imageUrl: "/images/image_8.jpg",
        thumbnail: "/images/image_8.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        duration: 60,
        views: 2310,
        location: "Islamabad",
        caption: "Coffee and friends, the best combo.",
        likes: [ayesha._id, bilal._id],
      },
      {
        user: ayesha._id,
        type: "post",
        imageUrl: "/images/image_7.jpg",
        location: "Home Studio",
        caption: "Sunlit corners are my favourite.",
        likes: [fatima._id],
      },
    ]);
    console.log("Created demo posts and reels");
  }

  // If an older seed already ran (photo-only reels) and actual video
  // reels do not exist yet, add just the demo video reels.
  const videoReelCount = await Post.countDocuments({
    type: "reel",
    video: { $exists: true, $nin: ["", null] },
  });
  if (postCount > 0 && videoReelCount === 0) {
    await Post.create([
      {
        user: bilal._id,
        type: "reel",
        imageUrl: "/images/image_5.jpg",
        thumbnail: "/images/image_5.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
        duration: 15,
        views: 1240,
        location: "Rainy Streets of Lahore",
        caption: "City lights in the rain.",
        likes: [ayesha._id],
      },
      {
        user: usman._id,
        type: "reel",
        imageUrl: "/images/image_4.jpg",
        thumbnail: "/images/image_4.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
        duration: 15,
        views: 860,
        location: "Karachi Coast",
        caption: "Waves doing their thing.",
        likes: [],
      },
      {
        user: fatima._id,
        type: "reel",
        imageUrl: "/images/image_8.jpg",
        thumbnail: "/images/image_8.jpg",
        video:
          "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
        duration: 60,
        views: 2310,
        location: "Islamabad",
        caption: "Coffee and friends, the best combo.",
        likes: [ayesha._id, bilal._id],
      },
    ]);
    console.log("Created demo video reels");
  }

  // Demo messages and notifications.
  const messageCount = await Message.countDocuments();
  if (messageCount === 0) {
    await Message.create([
      {
        sender: fatima._id,
        receiver: ayesha._id,
        text: "Ayesha, your Hunza post was really great!",
      },
      {
        sender: ayesha._id,
        receiver: fatima._id,
        text: "Thank you Fatima, your Karachi one is amazing too",
        isRead: true,
      },
      {
        sender: bilal._id,
        receiver: ayesha._id,
        text: "When should we plan the next shoot?",
      },
    ]);
    await Notification.create([
      {
        user: ayesha._id,
        fromUser: bilal._id,
        type: "follow",
        text: "followed you",
      },
      {
        user: ayesha._id,
        fromUser: fatima._id,
        type: "like",
        text: "liked your post",
      },
    ]);
    await Report.create({
      reporter: usman._id,
      reportedUser: fatima._id,
      reason: "Demo report: complaint about a spam comment",
    });
    console.log("Created demo messages, notifications, and report");
  }

  // Demo stories: 24-hour stories, so rings and the viewer work on the home page.
  // If live stories already exist, they are not created again.
  const storyCount = await Story.countDocuments({
    expiresAt: { $gt: new Date() },
  });
  if (storyCount === 0) {
    await Story.create([
      {
        user: bilal._id,
        image: "/images/image_3.jpg",
        caption: "Hunza evening",
      },
      {
        user: bilal._id,
        image: "/images/image_5.jpg",
        caption: "Rainy streets of Lahore",
      },
      {
        user: fatima._id,
        image: "/images/image_4.jpg",
        caption: "Karachi golden hour",
      },
      { user: usman._id, image: "/images/image_6.jpg", caption: "Museum day" },
      {
        user: ayesha._id,
        image: "/images/image_8.jpg",
        caption: "Morning chai",
      },
    ]);
    console.log("Created demo stories");
  }

  console.log("Seed complete. Admin login: admin@sharely.app / demo1234");
  await mongoose.disconnect();
}

// Script entry point; reports a clear message if an error occurs.
seedData().catch((error) => {
  console.log("Seed error:", error.message);
  process.exit(1);
});
