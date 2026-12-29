// Sample data: jab backend khaali ho ya band ho, to UI khaali na lage,
// is liye yeh demo posts/users dikhte hain. Asli data aate hi yeh hat jata hai.
// Shape bilkul backend jaisi rakhi hai taake components dono par chal saken.

export const sampleUsers = [
  { _id: "sample-maya", fullName: "Maya Lin", username: "maya.lin", profilePic: "/images/image_1.jpg", bio: "Visual designer & film photographer. Chasing morning light.", website: "mayalin.design", isVerified: true, followers: [1, 2, 3], following: [1, 2] },
  { _id: "sample-noah", fullName: "Noah Brooks", username: "noah.frames", profilePic: "/images/image_2.jpg", bio: "Travel & street photographer documenting quiet dusk light from Kyoto to Big Sur.", website: "noahframes.studio", isVerified: true, followers: [1, 2, 3, 4], following: [1] },
  { _id: "sample-elena", fullName: "Elena Studio", username: "elena.studio", profilePic: "/images/image_8.jpg", bio: "Coffee, coastlines aur quiet architecture.", website: "", isVerified: false, followers: [1], following: [1] },
  { _id: "sample-lucas", fullName: "Lucas Chen", username: "lucas.chen", profilePic: "/images/image_4.jpg", bio: "Ocean lover", website: "", isVerified: false, followers: [], following: [1] },
  { _id: "sample-sora", fullName: "Sora K", username: "sora.k", profilePic: "/images/image_5.jpg", bio: "Rainy streets, neon nights.", website: "", isVerified: false, followers: [], following: [] },
];

export const samplePosts = [
  {
    _id: "sample-post-1",
    type: "post",
    imageUrl: "/images/image_3.jpg",
    location: "Arashiyama, Kyoto",
    caption: "Caught the lanterns flickering on right after a warm evening shower in Kyoto. Nothing beats wet cobblestones at dusk.",
    likes: ["a", "b", "c"], shares: 2,
    comments: [{ _id: "c1", user: sampleUsers[0], text: "Yeh photo kamaal hai!" }],
    user: sampleUsers[1],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "sample-post-2",
    type: "post",
    imageUrl: "/images/image_4.jpg",
    location: "Big Sur, California",
    caption: "Golden hour over the cliffs never gets old.",
    likes: ["a", "b"],
    comments: [],
    user: sampleUsers[2],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "sample-post-3",
    type: "post",
    imageUrl: "/images/image_8.jpg",
    location: "Studio Cafe",
    caption: "Morning espresso and sketchbook time.",
    likes: ["a"],
    comments: [],
    user: sampleUsers[0],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "sample-post-4",
    type: "post",
    imageUrl: "/images/image_7.jpg",
    location: "Home Studio",
    caption: "Sunlit corners are my favourite.",
    likes: ["a", "b", "c", "d"],
    comments: [],
    user: sampleUsers[0],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "sample-reel-1",
    type: "reel",
    imageUrl: "/images/image_5.jpg",
    thumbnail: "/images/image_5.jpg",
    video: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4",
    duration: 15, views: 1240,
    location: "Rainy Streets",
    caption: "City lights in the rain.",
    likes: ["a", "b"], shares: 3,
    comments: [{ _id: "rc1", user: sampleUsers[0], text: "Wah, kamaal reel hai!" }],
    user: sampleUsers[1],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "sample-reel-2",
    type: "reel",
    imageUrl: "/images/image_4.jpg",
    thumbnail: "/images/image_4.jpg",
    video: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerJoyrides.mp4",
    duration: 15, views: 860,
    location: "Big Sur",
    caption: "Waves doing their thing.",
    likes: ["a"], shares: 1,
    comments: [],
    user: sampleUsers[3],
    createdAt: new Date().toISOString(),
  },
  {
    _id: "sample-reel-3",
    type: "reel",
    imageUrl: "/images/image_8.jpg",
    thumbnail: "/images/image_8.jpg",
    video: "https://storage.googleapis.com/gtv-videos-bucket/sample/ForBiggerFun.mp4",
    duration: 60, views: 2310,
    location: "Studio Cafe",
    caption: "Coffee aur dost, best combo.",
    likes: ["a", "b", "c"], shares: 5,
    comments: [],
    user: sampleUsers[2],
    createdAt: new Date().toISOString(),
  },
];

export const sampleStories = [
  { username: "Your story", image: "/images/image_1.jpg", isYou: true },
  { username: "lucas.chen", image: "/images/image_4.jpg" },
  { username: "elena.studio", image: "/images/image_8.jpg" },
  { username: "marcus_v", image: "/images/image_6.jpg" },
  { username: "sora.k", image: "/images/image_5.jpg" },
  { username: "noah.frames", image: "/images/image_2.jpg" },
];

// Sample story groups: shape bilkul backend jaisi hai (user + stories ki list),
// taake StoriesBar aur StoryViewer dono par chal saken.
export const sampleStoryGroups = [
  {
    user: sampleUsers[1],
    hasUnseen: true,
    stories: [
      { _id: "sample-story-1", image: "/images/image_3.jpg", caption: "Kyoto ki shaam", viewers: [], likes: [] },
      { _id: "sample-story-2", image: "/images/image_5.jpg", caption: "Barish wali galiyan", viewers: [], likes: [] },
    ],
  },
  {
    user: sampleUsers[2],
    hasUnseen: true,
    stories: [
      { _id: "sample-story-3", image: "/images/image_4.jpg", caption: "Big Sur golden hour", viewers: [], likes: [] },
    ],
  },
  {
    user: sampleUsers[3],
    hasUnseen: false,
    stories: [
      { _id: "sample-story-4", image: "/images/image_6.jpg", caption: "Museum day", viewers: [], likes: [] },
    ],
  },
  {
    user: sampleUsers[4],
    hasUnseen: true,
    stories: [
      { _id: "sample-story-5", image: "/images/image_5.jpg", caption: "Neon nights", viewers: [], likes: [] },
    ],
  },
];
