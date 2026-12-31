import { useState } from "react";
import { useNavigate } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import api from "../services/api";
import { uploadImage } from "../services/upload";
import { useAuth } from "../context/AuthContext";
import { btnGradient, btnPillLight, fieldClass, pageColumn } from "../ui";

// Edit Profile page: naam, bio, website, photo aur private account ki setting.
const labelClass = "mb-[7px] mt-3.5 text-[13px] font-bold";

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
    <AppLayout>
      <main className={pageColumn}>
        <h2 className="mb-2 text-[28px] font-bold max-md:text-[23px] max-[520px]:text-[21px]">Edit Profile</h2>

        <form className="max-w-[640px] rounded-3xl border border-line bg-white p-6 shadow-card dark:border-night-line dark:bg-night-card max-md:max-w-full max-md:p-[18px] max-[520px]:p-3.5" onSubmit={handleSave}>
          <div className="mb-2 flex items-center gap-4">
            <img src={profilePic} alt="Profile" className="h-[68px] w-[68px] rounded-full object-cover" />
            <div>
              <b>@{user?.username}</b>
              <p className="text-sm text-muted dark:text-night-muted">Nayi photo upload karo ya URL likho</p>
              <label className={`${btnPillLight} mt-2.5 inline-block cursor-pointer`}>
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

          {message && (
            <p className="my-3 rounded-[14px] bg-[#e7f8f1] px-4 py-3 text-sm text-[#067647]">{message}</p>
          )}

          <label className={labelClass}>Full name</label>
          <input className={`${fieldClass} w-full py-3`} value={fullName} onChange={(event) => setFullName(event.target.value)} />

          <label className={labelClass}>Bio</label>
          <textarea className={`${fieldClass} w-full py-3`} value={bio} onChange={(event) => setBio(event.target.value)} rows="3" />

          <label className={labelClass}>Website</label>
          <input
            className={`${fieldClass} w-full py-3`}
            value={website}
            onChange={(event) => setWebsite(event.target.value)}
            placeholder="yourwebsite.com"
          />

          <label className={labelClass}>Profile photo URL</label>
          <input
            className={`${fieldClass} w-full py-3`}
            value={profilePic}
            onChange={(event) => setProfilePic(event.target.value)}
          />

          <label className="mt-[18px] flex items-center justify-between gap-5 border-t border-[#f0ebfa] py-4 dark:border-night-line max-[520px]:gap-3">
            <span>
              <b>Private account</b>
              <small className="mt-[3px] block font-medium text-[#9ca3af]">
                Sirf approved followers tumhari posts dekh sakenge
              </small>
            </span>
            <input
              type="checkbox"
              className="h-[22px] w-[22px] accent-brand"
              checked={isPrivate}
              onChange={(event) => setIsPrivate(event.target.checked)}
            />
          </label>

          <button
            type="submit"
            className={`${btnGradient} mt-[22px] w-full px-8 max-[520px]:w-full min-[521px]:w-auto min-[521px]:min-w-[160px]`}
            disabled={saving}
          >
            {saving ? "Saving..." : "Save"}
          </button>
        </form>
      </main>
    </AppLayout>
  );
}

export default EditProfile;
