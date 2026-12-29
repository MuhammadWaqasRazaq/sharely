import { useState } from "react";
import { useNavigate } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { uploadImage } from "../services/upload";
import { useAuth } from "../context/AuthContext";

// Edit Profile page: naam, bio, website, photo aur private account ki setting.
// Save dabane par backend mein profile update ho jati hai.
function EditProfile() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState(user?.fullName || "");
  const [bio, setBio] = useState(user?.bio || "");
  const [website, setWebsite] = useState(user?.website || "");
  const [profilePic, setProfilePic] = useState(user?.profilePic || "/images/image_1.jpg");
  const [isPrivate, setIsPrivate] = useState(Boolean(user?.isPrivate));
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  // Save button: saari tabdeelian backend ko bhejta hai.
  async function handleSave(event) {
    event.preventDefault();
    setSaving(true);
    setMessage("");
    try {
      await api.put("/users/profile", { fullName, bio, website, profilePic, isPrivate });
      setMessage("Profile save ho gayi");
      setTimeout(() => navigate("/profile"), 700);
    } catch (error) {
      setMessage("Save nahi ho saka, backend chal raha hai?");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="page-column">
        <h2 className="page-title">Edit Profile</h2>

        <form className="card edit-card" onSubmit={handleSave}>
          <div className="edit-photo-row">
            <img src={profilePic} alt="Profile" />
            <div>
              <b>@{user?.username}</b>
              <p className="muted-text">Nayi photo upload karo ya URL likho</p>
            <label className="pill-button light upload-label">
              Photo upload karo
              <input
                type="file"
                accept="image/*"
                hidden
                onChange={async (event) => {
                  const file = event.target.files[0];
                  if (!file) return;
                  try {
                    setProfilePic(await uploadImage(file));
                  } catch (error) {
                    setMessage("Photo upload nahi hui, backend chal raha hai?");
                  }
                }}
              />
            </label>
            </div>
          </div>

          {message && <p className="success-box">{message}</p>}

          <label>Full name</label>
          <input value={fullName} onChange={(event) => setFullName(event.target.value)} />

          <label>Bio</label>
          <textarea value={bio} onChange={(event) => setBio(event.target.value)} rows="3" />

          <label>Website</label>
          <input value={website} onChange={(event) => setWebsite(event.target.value)} placeholder="yourwebsite.com" />

          <label>Profile photo URL</label>
          <input value={profilePic} onChange={(event) => setProfilePic(event.target.value)} />

          <label className="toggle-row">
            <span>
              <b>Private account</b>
              <small>Sirf approved followers tumhari posts dekh sakenge</small>
            </span>
            <input
              type="checkbox"
              checked={isPrivate}
              onChange={(event) => setIsPrivate(event.target.checked)}
            />
          </label>

          <button type="submit" className="gradient-button" disabled={saving}>
            {saving ? "Saving..." : "Save"}
          </button>
        </form>
      </main>
    </div>
  );
}

export default EditProfile;
