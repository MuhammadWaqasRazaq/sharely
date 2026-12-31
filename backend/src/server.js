const express = require("express");
const http = require("http");
const path = require("path");
const cors = require("cors");
const cookieParser = require("cookie-parser");
require("dotenv").config();

const connectDB = require("./config/db");
const { logStorageMode } = require("./config/cloudinary");
const { initSocket } = require("./socket");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const postRoutes = require("./routes/postRoutes");
const messageRoutes = require("./routes/messageRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const reportRoutes = require("./routes/reportRoutes");
const adminRoutes = require("./routes/adminRoutes");
const storyRoutes = require("./routes/storyRoutes");
const uploadRoutes = require("./routes/uploadRoutes");

const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./config/swagger");

const app = express();

// Behind Render's proxy (HTTPS ends at the proxy), this lets Express know the
// original request was HTTPS, which is required for Secure cookies to be set.
app.set("trust proxy", 1);

// For Socket.io, Express has to be wrapped inside a plain http server,
// because both REST requests and the socket connection run on the same port.
const httpServer = http.createServer(app);

// These three lines run on every request:
// cors lets the frontend talk to the backend,
// express.json reads the data in the request body,
// cookieParser reads the login token stored in the cookie.
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// In local mode, uploaded files live in this folder and are served at the /uploads URL.
// In Cloudinary mode, files live on cloudinary.com and this folder is not used.
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// Routes: all requests starting with /api/auth go to authRoutes.
app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/messages", messageRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/stories", storyRoutes);
app.use("/api/upload", uploadRoutes);

// API documentation (Swagger UI): http://localhost:5000/api-docs
// Raw OpenAPI JSON: http://localhost:5000/api-docs.json
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec, {
  customSiteTitle: "Sharely API Docs",
}));
app.get("/api-docs.json", (req, res) => {
  res.setHeader("Content-Type", "application/json");
  res.send(swaggerSpec);
});

// it will show a message when you open the backend URL in browser, like http://localhost:5000
app.get("/", (req, res) => {
  res.json({ success: true, message: "Sharely backend is running" });
});

// Start the real-time part (messages, typing, online status, notifications).
initSocket(httpServer);

// Server startup: first the database, then start listening on the port.
// Note: we use httpServer.listen instead of app.listen so that sockets work too.
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log("Server is running on port " + PORT + "(REST + Socket.io)");
    logStorageMode();
  });
});
