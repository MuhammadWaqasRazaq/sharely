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

// Socket.io ke liye Express ko aam http server ke andar lapaitna parta hai,
// kyunke REST requests aur socket connection dono aik hi port par chalte hain.
const httpServer = http.createServer(app);

// Yeh teen lines har request par chalti hain:
// cors frontend ko backend se baat karne deta hai,
// express.json body mein aaya data parhta hai,
// cookieParser cookie mein para login token parhta hai.
app.use(cors({ origin: process.env.CLIENT_URL, credentials: true }));
app.use(express.json());
app.use(cookieParser());

// Local mode mein upload ki hui files is folder mein hoti hain, /uploads URL se khulti hain.
// Cloudinary mode mein files cloudinary.com par hoti hain, yeh folder istemal nahi hota.
app.use("/uploads", express.static(path.join(__dirname, "..", "uploads")));

// Routes: /api/auth se shuru honay wali saari requests authRoutes mein jayengi.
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

// Real-time wala hissa shuru karo (message, typing, online, notification).
initSocket(httpServer);

// Server start karne wala hissa: pehle database, phir port par sunna shuru.
// Note: app.listen ki bajaye httpServer.listen hai, taake socket bhi chale.
const PORT = process.env.PORT || 5000;
connectDB().then(() => {
  httpServer.listen(PORT, () => {
    console.log("Server is running on port " + PORT + "(REST + Socket.io)");
    logStorageMode();
  });
});
