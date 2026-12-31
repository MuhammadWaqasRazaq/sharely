# Sharely

Instagram jaisi social media desktop web app. Yeh Waqas ka MERN learning project hai.

UI design (Google Stitch): https://stitch.google.com/projects/12314066776308404252

## Code ke rules

- Frontend aur backend bilkul alag folders mein hain.
- Code easy rakha hai, zyada advanced patterns nahi use kiye.
- Har function ke upar comment hai ke woh function kya karta hai.
- Design Stitch se liya hai: Rubik + Plus Jakarta Sans, violet `#7C3AED` se coral `#FF5A7A`,
  sidebar 260px, feed 640px, right panel 320px, cards 24px radius, buttons full pill.

## Folder structure

```text
sharely/
  frontend/   React app (jo user ko dikhta hai)
    src/
      pages/        Login, Signup, ForgotPassword, ResetPassword,
                    Home, Explore, Reels, CreatePost,
                    Profile, EditProfile, Notifications, Messages,
                    Settings, AdminDashboard
      components/   Sidebar, RightPanel, PostCard, StoriesBar, StoryViewer,
                    ProtectedRoute, AdminRoute
      context/      AuthContext (logged in user),
                    RealtimeContext (online, badges, toast)
      services/     api.js (REST), socket.js (real-time), upload.js (photo)
      data/         sampleData.js (backend khaali ho to demo data)
  backend/    Node + Express API (data aur logic)
    src/
      config/       db.js (MongoDB connection)
      models/       User, Post, Message, Story, Notification, Report, Setting
      routes/       auth, users, posts, messages, stories, upload,
                    notifications, reports, admin
      controllers/  har feature ke functions, comments ke saath
      middleware/   authMiddleware (login + admin check),
                    uploadMiddleware (multer photo upload)
      socket.js     Socket.io real-time (message, typing, online, notification)
    uploads/        upload ki hui photos (git mein nahi jati)
      utils/        generateToken, createNotification, sendEmail (nodemailer)
      seed.js       demo data banane ki script
```

## Features

**User features**
- Auth: signup, login, logout, JWT httpOnly cookie, blocked user login nahi kar sakta
- Forgot password: email par 15 minute wala reset link, token ka sirf hash database
  mein, generic jawab (account hai ya nahi pata nahi chalta), 5 minute rate limit
- Home feed: stories rings, posts, like, comment, save, share, suggested users
- Stories asal feature: apni story lagao (photo upload), ring click par viewer
  khulta hai, progress bars, 5 second auto-next, like, reply seedha chat mein,
  dekhi hui story ka ring gray, 24 ghantay baad story khud expire
- Real-time (Socket.io): message foran doosre ki screen par, typing indicator,
  online green dot, seen tick, live notification badge + toast, refresh nahi chahiye
- Photo/video upload: post, story, profile, chat photo aur reel video apni
  file se. Cloudinary credentials hon to files cloudinary.com par jati hain,
  warna local backend/uploads mein (neechay Cloudinary setup dekho)
- Explore: photo + reel grid (reel tile par hover se video preview chalta hai),
  categories, users search
- Asal video reels: 9:16 video player, scroll snap, jo reel screen par hai
  sirf wahi chalti hai (muted autoplay, speaker se awaaz), tap play/pause,
  double tap like dil animation ke saath, progress bar, views count,
  comments panel, follow button, share/save, up/down button aur keyboard arrows
- Create: post/story ke liye photo, reel ke liye asal video upload preview aur
  upload progress ke saath, thumbnail, caption, location
- Profile: apni aur doosre ki profile, posts/reels/saved tabs, followers/following list
- Follow / Unfollow, private account par follow request accept/delete
- Edit Profile: naam, bio, website, photo, private account on/off
- Messages: real-time chat, chat search, naya message user search, emoji picker,
  photo bhejna, typing, seen tick, timestamps, reaction, apna message delete,
  unread badges live
- PostCard: double-click like dil animation ke saath, post detail modal comments
  ke saath, share menu (link copy / dost ko bhejna, share count), options menu
  (report / unfollow / apni post delete), comment like
- Settings: private account on/off, dark mode, edit profile, logout
- Notifications: likes, comments, follows, follow requests
- Report: kisi post ya user ki report admin ko bhejna

**Admin Dashboard (sirf admin role)**
- Overview: total users, posts, reels, open reports, 7 din ka growth chart
- User Management: search, block/unblock, verify, make admin/remove admin, delete user
- Content Moderation: saari posts/reels dekhna aur delete karna, comments delete karna
- Reports: report dekhna, resolve ya dismiss karna
- Settings: site name, tagline, maintenance mode, registration on/off, auto moderation

**Data model ki aik khaas baat**
Comments alag collection ki bajaye Post ke andar embedded rakhe hain.
Seekhne ke liye yeh asaan hai: post lao, comments saath mil jate hain.
Reels bhi Post hi hain, sirf `type: "reel"` hota hai.

## API list

Swagger UI (interactive docs): backend chalu karke `http://localhost:5000/api-docs` kholein.
Raw OpenAPI JSON: `http://localhost:5000/api-docs.json`.
Swagger UI mein pehle `POST /api/auth/login` try karein, login cookie khud set ho jati hai,
phir protected routes seedha "Try it out" se test ho jate hain.

```text
Auth
  POST   /api/auth/register
  POST   /api/auth/login
  POST   /api/auth/logout
  GET    /api/auth/me
  POST   /api/auth/forgot-password        (email/username, reset link email hota hai)
  PUT    /api/auth/reset-password/:token  (naya password, seedha login bhi)

Users
  GET    /api/users/suggested
  GET    /api/users/search?q=naam
  GET    /api/users/:username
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
  POST   /api/posts/:id/view             (reel dekhi gayi, views +1)
  POST   /api/posts/:id/comments/:commentId/like
  DELETE /api/posts/:id

Stories
  POST   /api/stories
  GET    /api/stories              (grouped feed, expire wali nahi aati)
  POST   /api/stories/:id/view
  POST   /api/stories/:id/like
  POST   /api/stories/:id/reply    (reply message ban kar chat mein jata hai)
  DELETE /api/stories/:id

Upload
  POST   /api/upload               (form mein "image" file, 5 MB, URL + publicId wapis)
  POST   /api/upload/video         (form mein "video" file, mp4/webm/mov, 50 MB)

Messages (REST fallback hai, asal chat socket se jati hai)
  GET    /api/messages/conversations
  GET    /api/messages/:userId
  POST   /api/messages/:userId     (text ya photo)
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
  GET    /api/admin/users?search=naam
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

## Mobile app ke liye token authentication

Browser cookie use karta hai, lekin mobile app cookie nahi rakhti. Is liye
`POST /api/auth/register`, `POST /api/auth/login` aur `PUT /api/auth/reset-password/:token`
ke response mein `token` bhi aata hai (cookie bhi pehle ki tarah set hoti hai,
web app ko koi farq nahi parta).

Mobile app token ko save kare aur har protected request mein header bheje:

```http
Authorization: Bearer <token>
```

Socket.io connect karte waqt bhi wahi token bhejein:

```js
io("http://localhost:5000", { auth: { token } });
```

Logout par app apna saved token delete kar de (server cookie clear kar deta hai,
JWT khud stateless hai).

## Video reels kaise work karti hain

Reel bhi Post hi hai, sirf `type: "reel"` hota hai aur us mein `video`
(URL), `thumbnail`, `views` aur `duration` save hote hain.

1. Create page par Reel chuno, video file (mp4/webm/mov, zyada se zyada
   50 MB) upload karo. Preview player aur upload progress dikhega.
2. Video pehle `POST /api/upload/video` se upload hoti hai, URL milta hai,
   phir `POST /api/posts` se reel banti hai. Reel ke liye video zaroori hai,
   bina video backend 400 error deta hai.
3. Reels page par har reel 9:16 player mein chalti hai. Jo reel screen par
   hai sirf wahi play hoti hai (IntersectionObserver), baaki ruk jati hain.
   Scroll karne par agli reel snap hokar rukti hai.
4. Reel screen par aate hi `POST /api/posts/:id/view` se views aik barh
   jata hai. Tap se play/pause, double tap se like, speaker se awaaz.
5. Profile ke Reels tab mein thumbnail, play icon aur views dikhte hain,
   click karne se Reels page usi reel se khulta hai. Explore mein reel
   tile par mouse le jane se video preview chalta hai.

## Cloudinary setup (photos aur videos internet par rakhna)

Bina setup ke bhi sab chalta hai, files local `backend/uploads/` folder
mein jati hain aur server start par console mein "Storage: LOCAL mode"
likha aata hai. Asli website ke liye Cloudinary lagao, phir files
cloudinary.com par mehfooz rahengi aur server restart se nahi urengi.

1. [cloudinary.com](https://cloudinary.com) par free account banao.
2. Login karke Dashboard kholo. Wahan teeno values milengi:
   **Cloud Name**, **API Key** aur **API Secret**.
3. `backend/.env` file mein yeh teeno lines bhar do:

```text
CLOUDINARY_CLOUD_NAME=tumhara-cloud-name
CLOUDINARY_API_KEY=tumhari-api-key
CLOUDINARY_API_SECRET=tumhara-api-secret
```

4. Backend server restart karo (`Ctrl+C`, phir `npm run dev`).
   Console mein "Storage: Cloudinary ON" likha aana chahiye.
5. Website se aik photo post aur aik video reel upload karke test karo.
6. Cloudinary Dashboard mein **Media Library** kholo, wahan
   `sharely/images` aur `sharely/videos` folders mein tumhari files
   dikhni chahiye.

Note: API Secret kabhi code, GitHub ya kisi ke saath share mat karo.
Woh sirf tumhari `.env` file mein rehta hai, aur `.env` pehle se
`.gitignore` mein hai taake git mein na jaye. Post ya story delete
karne par uski photo/video Cloudinary se bhi delete ho jati hai,
kyunke har file ki `public_id` database mein save hoti hai.

## Real-time kaise work karta hai (Socket.io)

REST mein frontend poochta hai "kuch naya hai?". Socket mein connection
khula rehta hai, backend khud foran khabar bhej deta hai. Login wali
httpOnly cookie socket ke saath bhi jati hai, backend usi se pehchanta
hai ke socket kis user ka hai. Har user ka apna room hai (uski user ID),
khabar usi room mein emit hoti hai. Data pehle database mein save hota
hai, phir live bheja jata hai, is liye user offline ho to bhi kuch
nahi khota, wapis aa kar REST se le leta hai.

| Event | Kaun bhejta hai | Matlab |
|---|---|---|
| `sendMessage` | Frontend | Message bhejo, jawab mein ack (save ho gaya) |
| `newMessage` | Backend | Tumhein naya message aaya, screen par dikhao |
| `typing` / `stopTyping` | Dono taraf | Doosra likh raha hai / ruk gaya |
| `messageSeen` | Dono taraf | Chat parh li gayi, seen tick lagao |
| `messageDeleted` | Backend | Doosre ne apna message delete kiya |
| `messageReaction` | Backend | Message par reaction badla |
| `newNotification` | Backend | Like / comment / follow ki live khabar |
| `storyViewed` | Dono taraf | Story dekhi gayi, viewers count badla |
| `onlineUsers` | Backend | Connect hotay hi online list |
| `userOnline` / `userOffline` | Backend | Koi aaya / gaya, green dot badlo |

Photo upload: frontend file `POST /api/upload` par bhejta hai, multer
usay `backend/uploads/` mein save karta hai aur URL wapis deta hai
(masalan `/uploads/123-photo.jpg`). Wahi URL post, story, profile ya
chat photo mein save ho jata hai. Sirf image, zyada se zyada 5 MB.

## Forgot password kaise work karta hai

```text
Login page par "Forgot password?"
        |
        v
ForgotPassword page: email ya username likho
        |  POST /api/auth/forgot-password
        v
Backend: user dhoondo (mila ya na mila, jawab hamesha aik jaisa generic)
        |  crypto se random token banao
        |  database mein sirf token ka SHA-256 hash + 15 minute expiry save karo
        v
Nodemailer se email bhejo: CLIENT_URL/reset-password/<token>
        |
        v
ResetPassword page: naya password + confirm, Show/Hide button
        |  PUT /api/auth/reset-password/:token
        v
Backend: token ka hash milao, expiry check karo, bcrypt se naya password
save karo, token saaf karo (link dobara nahi chalega), JWT cookie se
seedha login kar do
```

**Email setup (backend/.env)**

- `EMAIL_HOST`, `EMAIL_PORT`, `EMAIL_USER`, `EMAIL_PASS`, `EMAIL_FROM`
- **Gmail:** `EMAIL_HOST=smtp.gmail.com`, `EMAIL_PORT=587`,
  `EMAIL_USER=tumhari@gmail.com`, aur `EMAIL_PASS` mein Gmail ka
  **App Password** likho (Google Account > Security > 2-Step Verification >
  App passwords). Asal Gmail password kaam nahi karega.
- **Mailtrap (test ke liye best):** mailtrap.io par free account banao,
  inbox ki SMTP values (host, port, user, pass) .env mein likh do.
  Emails asal inbox ki bajaye Mailtrap mein dikhengi, test asaan ho jata hai.
- **SMTP set na ho to:** `NODE_ENV=development` mein reset link backend
  console par print hota hai aur forgot password ke jawab mein
  `devResetUrl` bhi milta hai, jo page par dikh jata hai. Is se bina
  email setup kiye poora feature test ho sakta hai.
  `NODE_ENV=production` mein link kabhi jawab/console mein nahi aata,
  sirf email mein jata hai.

**Security notes**

- Database mein asal reset token kabhi save nahi hota, sirf uska hash
  hota hai. Database leak ho jaye to bhi koi reset link nahi bana sakta.
- Link sirf 15 minute valid hai aur aik dafa use honay ke baad khatam.
- Jawab generic hai: account ho ya na ho, message aik jaisa, taake koi
  yeh na jaan sake ke kaun sa email Sharely par registered hai.
- Rate limit: aik user 5 minute mein dobara reset request nahi kar sakta,
  taake kisi ke inbox mein spam na ho.
- Naya password bhi bcrypt hash karke save hota hai, asal password
  kahin nahi rakha jata.

## Chalane ka tareeqa

1. MongoDB Atlas par free cluster banao aur connection string lo.
2. `backend/.env.example` ko copy karke `backend/.env` banao aur apni values likho:
   `MONGO_URI`, `JWT_SECRET`, `PORT=5000`, `CLIENT_URL=http://localhost:5173`
3. Demo data chahiye to seed chalao (neechay dekho).
4. Do terminal kholo:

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

Note: backend band ya khaali ho to frontend sample data dikha deta hai,
taake UI phir bhi bhara hua lage. Asli data aate hi sample hat jata hai.

## Demo seed

```bash
cd backend
npm run seed
```

Is se demo users, posts, reels, stories, messages, notifications aur aik report ban jati hai.
Sab demo accounts ka password hai: `demo1234`

- Admin: `admin@sharely.app` / `demo1234` (Ahmed Raza)
- Ayesha: `ayesha@sharely.app` / `demo1234`
- Bilal: `bilal@sharely.app` / `demo1234`
- Fatima: `fatima@sharely.app` / `demo1234`
- Usman: `usman@sharely.app` / `demo1234`

Seed dobara chalane se duplicate users nahi bante.

## Pehla admin kaise banayen

Do tareeqay hain:

1. **Seed wala admin use karo:** `npm run seed` ke baad
   `admin@sharely.app` / `demo1234` se login karo, sidebar mein Admin Dashboard aa jayega.

2. **Apne account ko admin banao:** pehle website par signup karo, phir
   MongoDB Atlas mein `sharely` database ki `users` collection kholo,
   apna user dhoondo aur uska `role` `"user"` se badal kar `"admin"` kar do.
   Logout karke dobara login karo, Admin Dashboard dikhne lagega.

## Abhi jo baaki hai (agle features)

- Cloudinary credentials na hon to upload local hai (`backend/uploads/`).
  Asli website ke liye Cloudinary setup kar lo (neechay section hai),
  warna server restart par local files ur sakti hain.
- Reel video jaisi upload hoti hai waisi hi chalti hai, transcoding
  (video ko choti quality mein badalna) nahi hoti. Bari video slow
  internet par dair se chalegi, is liye choti mp4 best hai.
- Google login button abhi sirf design hai.
- Email verification baaki hai (forgot password ho gaya hai, neechay dekho).
- Full live test ke liye MongoDB Atlas ka `MONGO_URI` backend/.env mein
  dalna hoga, phir `npm run seed` se demo data aa jayega.
