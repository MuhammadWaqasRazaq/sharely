const mongoose = require("mongoose");

// Setting model: the entire site's settings are stored in a single document.
// These values are changed from the admin dashboard.
const settingSchema = new mongoose.Schema(
  {
    siteName: { type: String, default: "Sharely" },
    tagline: { type: String, default: "Share your moments" },
    maintenanceMode: { type: Boolean, default: false },
    allowRegistration: { type: Boolean, default: true },
    autoModeration: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const Setting = mongoose.model("Setting", settingSchema);

module.exports = Setting;
