# Sharely

An Instagram-like social media desktop web app. This is Waqas's MERN learning project.

UI design (Google Stitch): https://stitch.google.com/projects/12314066776308404252

## Code rules

- Frontend and backend live in completely separate folders.
- The code is kept simple; no advanced patterns are used.
- Every function has a comment above it explaining what it does.
- The design comes from Stitch: Rubik + Plus Jakarta Sans, violet `#7C3AED` to coral `#FF5A7A`,
  sidebar 260px, feed 640px, right panel 320px, cards 24px radius, full-pill buttons.

## Folder structure

```text
sharely/
  frontend/   React app (what the user sees)
    src/
      pages/        Login, Signup, ForgotPassword, ResetPassword,
                    Home, Explore, Reels, CreatePost,
                    Profile, EditProfile, Notifications, Messages,
                    Settings, AdminDashboard
      components/   Sidebar, RightPanel, PostCard, StoriesBar, StoryViewer,
                    PostDetailModal, ProtectedRoute, AdminRoute
      context/      AuthContext (logged in user),
                    RealtimeContext (online, badges, toast)
      services/     api.js (REST), socket.js (real-time), upload.js (photo)
      data/         sampleData.js (demo data when backend is empty)
  backend/    Node + Express API (data and logic)
    src/
      config/       db.js (MongoDB connection)
      models/       User, Post, Message, Story, Notification, Report, Setting
      routes/       auth, users, posts, messages, stories, upload,
                    notifications, reports, admin
      controllers/  functions for each feature, with comments
      middleware/   authMiddleware (login + admin check),
                    uploadMiddleware (multer photo upload)
      socket.js     Socket.io real-time (message, typing, online, notification)
      utils/        generateToken, createNotification, sendEmail (nodemailer)
    uploads/        uploaded photos (not committed to git)
      seed.js       script to create demo data
```

## Features

**User features**
- Auth: signup, login, logout, JWT httpOnly cookie; blocked users cannot log in
- Forgot password: 15-minute reset link sent by email, only the token hash is stored in the
  database, generic response (doesn't reveal whether an account exists), 5-minute rate limit
- Home feed: story rings, posts, like, comment, save, share, suggested users
- Stories: post your own story (photo upload), clicking a ring opens the viewer,
  progress bars, 5-second auto-next, like, reply lands directly in chat,
  seen stories get a gray ring, stories expire automatically after 24 hours
- Real-time (Socket.io): messages appear on the other person's screen instantly, typing indicator,
  online green dot, seen ticks, live notification badge + toast, no refresh needed
- Photo/video upload: posts, stories, profile, chat photos and reel videos from your own
  files. If Cloudinary credentials exist, files go to cloudinary.com;
  otherwise they stay in local backend/uploads (see Cloudinary setup below)
- Explore: photo + reel grid (hovering a reel tile plays a video preview),
  categories, user search
- Real video reels: 9:16 video player, scroll snap, only the reel currently on screen
  plays (muted autoplay, unmute with the speaker), tap to play/pause,
  double tap to like with a heart animation, progress bar, views count,
  comments panel, follow button, share/save, up/down buttons and keyboard arrows
- Create: photo for post/story, real video upload for reels with preview and
  upload progress, thumbnail, caption, location
- Profile: your own and other users' profiles, posts/reels/saved tabs, followers/following list
  (clicking a profile photo opens a post detail modal)
- Follow / Unfollow, follow request accept/delete for private accounts
- Edit Profile: name, bio, website, photo, private account on/off
- Messages: real-time chat, chat search, user search for a new message, emoji picker,
  send photos, typing, seen ticks, timestamps, reactions, delete your own message,
  live unread badges
- PostCard: double-click like with heart animation, post detail modal with comments,
  share menu (copy link / send to a friend, share count), options menu
  (report / unfollow / delete your own post), comment likes
- Settings: private account on/off, dark mode, edit profile, logout
- Notifications: likes, comments, follows, follow requests
- Report: send a report for a post or user to the admin

**Admin Dashboard (admin role only)**
- Overview: total users, posts, reels, open reports, 7-day growth chart
- User Management: search, block/unblock, verify, make admin/remove admin, delete user
- Content Moderation: view and delete all posts/reels, delete comments
- Reports: view reports, resolve or dismiss them
- Settings: site name, tagline, maintenance mode, registration on/off, auto moderation

**One special thing about the data model**
Comments are embedded inside the Post instead of a separate collection.
That makes it easier to learn: fetch a post and its comments come along with it.
Reels are also Posts, just with `type: "reel"`.

## API list

Swagger UI (interactive docs): start the backend and open `http://localhost:5000/api-docs`.
Raw OpenAPI JSON: `http://localhost:5000/api-docs.json`.
In Swagger UI, first try `POST /api/auth/login` — the login cookie is set automatically,
after which protected routes can be tested directly with "Try it out".

```text
Auth
  POST   /api/auth/register
  POST   /api/auth/login
  POST   /api/auth/logout
  GET    /api/auth/me
  POST   /api/auth/forgot-password        (email/username, a reset link is emailed)
  PUT    /api/auth/reset-password/:token  (new password, also logs you in)

Users
  GET    /api/users/suggested
  GET    /api/users/search?q=name
  GET    /api/users/:username
  GET    /api/users/saved
  PUT    /api/users/profile
  POST   /api/users/:id/follow
  POST   /api/users/:id/unfollow
  GET    /api/users/:username/followers
  GET    /api/users/:username/following
  POST   /api/users/follow-requests/:id/accept
  DELETE /api/users/follow-requests/:id

Posts
  POST   /api/posts
  GET    /api/posts/feed
  GET    /api/posts/explore
  GET    /api/posts/reels
  GET    /api/posts/:id
  POST   /api/posts/:id/like
  POST   /api/posts/:id/save
  POST   /api/posts/:id/comments
  DELETE /api/posts/:id/comments/:commentId
  POST   /api/posts/:id/share
  POST   /api/posts/:id/view             (reel was viewed, views +1)
  POST   /api/posts/:id/comments/:commentId/like
  DELETE /api/posts/:id

Stories
  POST   /api/stories
  GET    /api/stories              (grouped feed, expired stories are not returned)
  POST   /api/stories/:id/view
  POST   /api/stories/:id/like
  POST   /api/stories/:id/reply    (reply becomes a message in chat)
  DELETE /api/stories/:id

Upload
  POST   /api/upload               ("image" file in form, 5 MB, returns URL + publicId)
  POST   /api/upload/video         ("video" file in form, mp4/webm/mov, 50 MB)

Messages (REST is a fallback; real chat goes over the socket)
  GET    /api/messages/conversations
  GET    /api/messages/:userId
  POST   /api/messages/:userId     (text or photo)
  PUT    /api/messages/:userId/seen
  DELETE /api/messages/message/:id
  POST   /api/messages/message/:id/react

Notifications
  GET    /api/notifications
  PUT    /api/notifications/read

Reports
  POST   /api/reports

Admin (protect + adminOnly)
  GET    /api/admin/overview
  GET    /api/admin/users?search=name
  PUT    /api/admin/users/:id/block
  PUT    /api/admin/users/:id/verify
  PUT    /api/admin/users/:id/role
  DELETE /api/admin/users/:id
  GET    /api/admin/content
  DELETE /api/admin/content/:id
  DELETE /api/admin/content/:id/comments/:commentId
  GET    /api/admin/reports
  PUT    /api/admin/reports/:id
  GET    /api/admin/settings
  PUT    /api/admin/settings
```

## Token authentication for the mobile app

The browser uses cookies, but a mobile app doesn't store cookies. That's why
`POST /api/auth/register`, `POST /api/auth/login` and `PUT /api/auth/reset-password/:token`
responses also include a `token` (the cookie is still set as before, so the
web app is unaffected).

The mobile app should save the token and send it in the header of every protected request:

```http
Authorization: Bearer <token>
```

Send the same token when connecting to Socket.io:

```js
io("http://localhost:5000", { auth: { token } });
```

On logout, the app should delete its saved token (the server clears the cookie,
and the JWT itself is stateless).

## How video reels work

A reel is also a Post, just with `type: "reel"`, and it stores `video`
(URL), `thumbnail`, `views` and `duration`.

1. On the Create page, choose Reel and upload a video file (mp4/webm/mov,
   maximum 50 MB). A preview player and upload progress are shown.
2. The video is first uploaded with `POST /api/upload/video` to get a URL,
   then `POST /api/posts` creates the reel. A video is required for a reel;
   without one the backend returns a 400 error.
3. On the Reels page, every reel plays in a 9:16 player. Only the reel currently
   on screen plays (IntersectionObserver); the rest pause.
   Scrolling snaps to and stops on the next reel.
4. As soon as a reel appears on screen, `POST /api/posts/:id/view` increments
   views by one. Tap to play/pause, double tap to like, speaker to unmute.
5. The Reels tab on a profile shows the thumbnail, play icon and views;
   clicking it opens the Reels page at that reel. On Explore, hovering a reel
   tile plays a video preview.

## Cloudinary setup (keeping photos and videos on the internet)

Everything works without any setup: files go to the local `backend/uploads/` folder,
and the console says "Storage: LOCAL mode" on server start. For a real website,
set up Cloudinary so files are safely stored on cloudinary.com and don't disappear
on server restart.

1. Create a free account at [cloudinary.com](https://cloudinary.com).
2. Log in and open the Dashboard. You'll find three values there:
   **Cloud Name**, **API Key** and **API Secret**.
3. Fill in these three lines in `backend/.env`:

```text
CLOUDINARY_CLOUD_NAME=your-cloud-name
CLOUDINARY_API_KEY=your-api-key
CLOUDINARY_API_SECRET=your-api-secret
```

4. Restart the backend server (`Ctrl+C`, then `npm run dev`).
   You should see "Storage: Cloudinary ON" in the console.
5. Upload one photo post and one video reel from the website to test.
6. Open **Media Library** in the Cloudinary Dashboard; your files should appear in the
   `sharely/images` and `sharely/videos` folders.

Note: Never share the API Secret in code, on GitHub, or with anyone.
It stays only in your `.env` file, and `.env` is already listed in
`.gitignore` so it doesn't go to git. When a post or story is deleted,
its photo/video is deleted from Cloudinary too, because each file's
`public_id` is saved in the database.

## How real-time works (Socket.io)

With REST, the frontend asks "is there anything new?". With Socket, the connection
stays open and the backend sends updates immediately. The login httpOnly cookie
is also sent with the socket, and the backend uses it to identify which user
the socket belongs to. Each user has their own room (their user ID), and
updates are emitted only to that room. Data is saved to the database first,
then sent live, so nothing is lost if the user is offline — they get it from
REST when they come back.

| Event | Who sends it | Meaning |
|---|---|---|
| `sendMessage` | Frontend | Send a message, response is an ack (saved) |
| `newMessage` | Backend | You have a new message, show it on screen |
| `typing` / `stopTyping` | Both ways | The other person is typing / stopped |
| `messageSeen` | Both ways | Chat was read, show seen tick |
| `messageDeleted` | Backend | The other person deleted their message |
| `messageReaction` | Backend | A message reaction changed |
| `newNotification` | Backend | Live like / comment / follow notification |
| `storyViewed` | Both ways | A story was viewed, viewers count changed |
| `onlineUsers` | Backend | Online list right after connecting |
| `userOnline` / `userOffline` | Backend | Someone came online / went offline, update green dot |

Photo upload: the frontend sends the file to `POST /api/upload`; multer
saves it in `backend/uploads/` and returns the URL (for example
`/uploads/123-photo.jpg`). That URL is saved in the post, story, profile or
chat photo. Images only, maximum 5 MB.

## How forgot password works

```text
"Forgot password?" on the Login page
        |
        v
ForgotPassword page: enter email or username
        |  POST /api/auth/forgot-password
        v
Backend: find the user (found or not, the response is always the same generic one)
        |  generate a random token with crypto
        |  store only the token's SHA-256 hash + 15-minute expiry in the database
        v
Send email via Nodemailer: CLIENT_URL/reset-password/<token>
        |
        v
ResetPassword page: new password + confirm, Show/Hide button
        |  PUT /api/auth/reset-password/:token
        v
Backend: match the token hash, check expiry, save the new password with bcrypt,
clear the token (link can't be used again), log the user in directly via JWT cookie
```

**Email setup (backend/.env)**

- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`
- **Gmail:** `EMAIL_HOST=smtp.gmail.com`, `EMAIL_PORT=587`,
  `EMAIL_USER=your@gmail.com`, and for `EMAIL_PASS` use your Gmail
  **App Password** (Google Account > Security > 2-Step Verification >
  App passwords). Your regular Gmail password won't work.
- **Mailtrap (best for testing):** create a free account at mailtrap.io and
  put the inbox's SMTP values (host, port, user, pass) in .env.
  Emails show up in Mailtrap instead of a real inbox, making testing easy.
- **If SMTP isn't configured:** with `NODE_ENV=development` the reset link is printed
  in the backend console and the forgot-password response also includes
  `devResetUrl`, which is shown on the page. This lets you test the whole feature
  without email setup. With `NODE_ENV=production` the link never appears in the
  response or console; it is only sent by email.

**Security notes**

- The actual reset token is never stored in the database, only its hash.
  Even if the database leaks, nobody can create a reset link.
- The link is valid for only 15 minutes and stops working after one use.
- The response is generic: whether or not an account exists, the message is the same,
  so nobody can find out which emails are registered on Sharely.
- Rate limit: a user cannot request another reset within 5 minutes,
  so nobody's inbox gets spammed.
- The new password is also saved as a bcrypt hash; the actual password is
  never stored anywhere.

## How to run

1. Create a free cluster on MongoDB Atlas and copy the connection string.
2. Copy `backend/.env.example` to `backend/.env` and fill in your values:
   `MONGO_URI`, `JWT_SECRET`, `PORT=5000`, `CLIENT_URL=http://localhost:5173`
3. If you want demo data, run the seed (see below).
4. Open two terminals:

Terminal 1 (backend):
```bash
cd backend
npm install
npm run dev
```

Terminal 2 (frontend):
```bash
cd frontend
npm install
npm run dev
```

Frontend: http://localhost:5173
Backend: http://localhost:5000

Note: if the backend is down or empty, the frontend shows sample data so the
UI still looks full. As soon as real data arrives, the samples disappear.

## Demo seed

```bash
cd backend
npm run seed
```

This creates demo users, posts, reels, stories, messages, notifications and one report.
All demo accounts have the password: `demo1234`

- Admin: `admin@sharely.app` / `demo1234` (Ahmed Raza)
- Ayesha: `ayesha@sharely.app` / `demo1234`
- Bilal: `bilal@sharely.app` / `demo1234`
- Fatima: `fatima@sharely.app` / `demo1234`
- Usman: `usman@sharely.app` / `demo1234`

Running the seed again does not create duplicate users.

## How to make the first admin

There are two ways:

1. **Use the seeded admin:** after `npm run seed`, log in with
   `admin@sharely.app` / `demo1234` and Admin Dashboard will appear in the sidebar.

2. **Make your own account admin:** sign up on the website first, then open the
   `users` collection in the `sharely` database on MongoDB Atlas,
   find your user and change its `role` from `"user"` to `"admin"`.
   Log out and log back in, and Admin Dashboard will appear.

## What's still left (next features)

- Without Cloudinary credentials, uploads are local (`backend/uploads/`).
  Set up Cloudinary for a real website (there is a section below),
  otherwise local files may be lost on server restart.
- Reel videos play as uploaded; there is no transcoding
  (converting a video to a smaller quality). Large videos will take time to
  load on slow internet, so a small mp4 is best.
- The Google login button is only design for now.
- Email verification is still pending (forgot password is done, see below).
- For a full live test, put the MongoDB Atlas `MONGO_URI` in backend/.env,
  then `npm run seed` will load the demo data.
