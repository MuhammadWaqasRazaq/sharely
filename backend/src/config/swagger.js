const path = require("path");
const swaggerJSDoc = require("swagger-jsdoc");

// OpenAPI (Swagger) specification.
// Paths src/routes/*.js ke JSDoc comments se aate hain, schemas yahan define hain.
const options = {
  definition: {
    openapi: "3.0.3",
    info: {
      title: "Sharely API",
      version: "1.0.0",
      description:
        "Sharely social media app ki REST API (auth, users, posts, reels, stories, messages, notifications, reports, admin).\n\n" +
        "**Authentication:** Login/register par `token` naam ki httpOnly cookie set hoti hai. " +
        "Swagger UI mein pehle `/api/auth/login` ya `/api/auth/register` try karein, phir cookie khud hi protected routes par bhej di jayegi.\n\n" +
        "Real-time events (messages, notifications, typing, online status) Socket.io se chalte hain, is document mein nahi hain.",
    },
    servers: [
      { url: "/api", description: "Same origin" },
      { url: "http://localhost:5000/api", description: "Local development" },
    ],
    components: {
      securitySchemes: {
        cookieAuth: {
          type: "apiKey",
          in: "cookie",
          name: "token",
          description: "JWT token httpOnly cookie mein. Login/register karte hi set ho jata hai.",
        },
      },
      schemas: {
        SuccessResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: true },
            message: { type: "string", example: "Operation successful" },
          },
        },
        ErrorResponse: {
          type: "object",
          properties: {
            success: { type: "boolean", example: false },
            message: { type: "string", example: "Error message" },
          },
        },
        User: {
          type: "object",
          properties: {
            _id: { type: "string", example: "665f1c2a9b1e2a3f4c5d6e7f" },
            fullName: { type: "string", example: "Ali Ahmed" },
            username: { type: "string", example: "ali" },
            email: { type: "string", format: "email", example: "ali@example.com" },
            profilePic: { type: "string", example: "/uploads/123-pic.jpg" },
            bio: { type: "string", example: "Hello world" },
            website: { type: "string", example: "https://ali.dev" },
            isPrivate: { type: "boolean", example: false },
            isVerified: { type: "boolean", example: false },
            role: { type: "string", enum: ["user", "admin"], example: "user" },
            followers: { type: "array", items: { type: "string" } },
            following: { type: "array", items: { type: "string" } },
            savedPosts: { type: "array", items: { type: "string" } },
            isBlocked: { type: "boolean", example: false },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        Comment: {
          type: "object",
          properties: {
            _id: { type: "string" },
            user: {
              oneOf: [{ type: "string" }, { $ref: "#/components/schemas/User" }],
            },
            text: { type: "string" },
            likes: { type: "array", items: { type: "string" } },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        Post: {
          type: "object",
          properties: {
            _id: { type: "string" },
            user: { $ref: "#/components/schemas/User" },
            type: { type: "string", enum: ["post", "reel"] },
            imageUrl: { type: "string" },
            video: { type: "string" },
            thumbnail: { type: "string" },
            imagePublicId: { type: "string" },
            videoPublicId: { type: "string" },
            duration: { type: "number" },
            caption: { type: "string" },
            location: { type: "string" },
            views: { type: "number" },
            shares: { type: "number" },
            likes: { type: "array", items: { type: "string" } },
            comments: { type: "array", items: { $ref: "#/components/schemas/Comment" } },
            createdAt: { type: "string", format: "date-time" },
            updatedAt: { type: "string", format: "date-time" },
          },
        },
        Story: {
          type: "object",
          properties: {
            _id: { type: "string" },
            user: { $ref: "#/components/schemas/User" },
            image: { type: "string" },
            imagePublicId: { type: "string" },
            caption: { type: "string" },
            viewers: { type: "array", items: { type: "string" } },
            likes: { type: "array", items: { type: "string" } },
            expiresAt: { type: "string", format: "date-time" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Message: {
          type: "object",
          properties: {
            _id: { type: "string" },
            sender: { type: "string" },
            receiver: { type: "string" },
            text: { type: "string" },
            image: { type: "string" },
            storyImage: { type: "string" },
            reactions: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  user: { type: "string" },
                  emoji: { type: "string" },
                },
              },
            },
            isRead: { type: "boolean" },
            isDeleted: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Notification: {
          type: "object",
          properties: {
            _id: { type: "string" },
            user: { type: "string" },
            fromUser: { $ref: "#/components/schemas/User" },
            type: {
              type: "string",
              enum: ["like", "comment", "follow", "follow_request", "story_like", "message"],
            },
            post: { $ref: "#/components/schemas/Post" },
            text: { type: "string" },
            isRead: { type: "boolean" },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Report: {
          type: "object",
          properties: {
            _id: { type: "string" },
            reporter: { $ref: "#/components/schemas/User" },
            reportedUser: { $ref: "#/components/schemas/User" },
            reportedPost: { $ref: "#/components/schemas/Post" },
            reason: { type: "string" },
            status: { type: "string", enum: ["open", "resolved", "dismissed"] },
            createdAt: { type: "string", format: "date-time" },
          },
        },
        Settings: {
          type: "object",
          properties: {
            _id: { type: "string" },
            siteName: { type: "string", example: "Sharely" },
            tagline: { type: "string", example: "Share your moments" },
            maintenanceMode: { type: "boolean", example: false },
            allowRegistration: { type: "boolean", example: true },
            autoModeration: { type: "boolean", example: false },
          },
        },
      },
      responses: {
        Unauthorized: {
          description: "Login nahi hai ya token galat/expire hai",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
              example: { success: false, message: "Pehle login karo" },
            },
          },
        },
        Forbidden: {
          description: "Permission nahi hai (admin only ya doosre ki cheez)",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
              example: { success: false, message: "Yeh sirf admin ke liye hai" },
            },
          },
        },
        NotFound: {
          description: "Cheez nahi mili",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
              example: { success: false, message: "Not found" },
            },
          },
        },
        ValidationError: {
          description: "Ghalat ya adhoori request",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
              example: { success: false, message: "Validation error" },
            },
          },
        },
        ServerError: {
          description: "Server error",
          content: {
            "application/json": {
              schema: { $ref: "#/components/schemas/ErrorResponse" },
              example: { success: false, message: "Server error: ..." },
            },
          },
        },
      },
      parameters: {
        MongoId: {
          name: "id",
          in: "path",
          required: true,
          description: "MongoDB ObjectId",
          schema: { type: "string", example: "665f1c2a9b1e2a3f4c5d6e7f" },
        },
        Username: {
          name: "username",
          in: "path",
          required: true,
          description: "User ka username",
          schema: { type: "string", example: "ali" },
        },
      },
    },
    security: [{ cookieAuth: [] }],
    tags: [
      { name: "Auth", description: "Register, login, logout, current user, password reset" },
      { name: "Users", description: "Profiles, search, follow/unfollow, follow requests" },
      { name: "Posts", description: "Posts, reels, likes, saves, comments, shares, views" },
      { name: "Stories", description: "24-hour stories" },
      { name: "Messages", description: "Direct messages (REST fallback, realtime via Socket.io)" },
      { name: "Notifications", description: "User notifications" },
      { name: "Reports", description: "Report posts or users" },
      { name: "Upload", description: "Image and video upload (multipart/form-data)" },
      { name: "Admin", description: "Admin-only moderation and settings" },
    ],
  },
  // Forward slashes zaroori hain taake glob Windows par bhi chale.
  apis: [path.join(__dirname, "..", "routes", "*.js").split(path.sep).join("/")],
};

const swaggerSpec = swaggerJSDoc(options);

module.exports = swaggerSpec;
