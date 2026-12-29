const mongoose = require("mongoose");

// Setting model: poori website ki settings aik hi document mein rakhi hain.
// Admin dashboard se yahi values badli jati hain.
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
