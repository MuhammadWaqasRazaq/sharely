import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { sampleUsers } from "../data/sampleData";

// RightPanel home ke right side wala hissa hai:
// apni profile aur Suggested users Follow button ke saath.
// 1200px se choti screen par yeh panel chhup jata hai (jagah feed ko milti hai).
function RightPanel() {
  const { user } = useAuth();
  const [suggested, setSuggested] = useState([]);
  const [followingIds, setFollowingIds] = useState([]);

  // Page khulne par backend se suggested users mangta hai.
  useEffect(() => {
    async function loadSuggested() {
      try {
        const response = await api.get("/users/suggested");
        setSuggested(response.data.users.length > 0 ? response.data.users : sampleUsers.slice(1));
      } catch (error) {
        setSuggested(sampleUsers.slice(1));
      }
    }
    loadSuggested();
  }, []);

  // Follow/Unfollow: UI foran badalta hai, backend ko bhi bata deta hai.
  async function toggleFollow(person) {
    const isFollowing = followingIds.includes(person._id);
    setFollowingIds(
      isFollowing
        ? followingIds.filter((id) => id !== person._id)
        : [...followingIds, person._id]
    );
    try {
      await api.post("/users/" + person._id + (isFollowing ? "/unfollow" : "/follow"));
    } catch (error) {
      // Sample user par backend nahi hota, UI phir bhi badal jata hai.
    }
  }

  return (
    <aside className="sticky top-0 hidden h-screen w-[320px] flex-none self-start overflow-y-auto px-6 py-8 after:pointer-events-none after:absolute after:inset-y-0 after:left-0 after:w-px after:bg-gradient-to-b after:from-transparent after:via-[#e7e0f7] after:to-transparent dark:after:via-[#2e2850] min-[1201px]:block">
      <div className="flex items-center gap-3">
        <img src={user?.profilePic || "/images/image_1.jpg"} alt={user?.fullName} className="h-[46px] w-[46px] rounded-full object-cover" />
        <div>
          <div className="text-sm font-extrabold">{user?.fullName}</div>
          <div className="text-[13px] text-muted dark:text-night-muted">@{user?.username}</div>
        </div>
        <a href="#" className="ml-auto text-[13px]">Switch</a>
      </div>

      <div className="mb-4 mt-[30px] flex items-center justify-between">
        <b className="text-[15px]">Suggested for you</b>
        <span className="text-[13px] font-bold text-[#9ca3af]">See All</span>
      </div>

      {suggested.map((person) => {
        const isFollowing = followingIds.includes(person._id);
        return (
          <div key={person._id} className="mb-4 flex items-center gap-3">
            <img src={person.profilePic || "/images/image_1.jpg"} alt={person.username} className="h-[42px] w-[42px] rounded-full object-cover" />
            <div>
              <Link to={"/profile/" + person.username} className="text-sm font-extrabold text-ink dark:text-night-text">
                {person.username}
              </Link>
              <div className="text-[12.5px] text-[#9ca3af]">Suggested for you</div>
            </div>
            <button
              onClick={() => toggleFollow(person)}
              className={`ml-auto rounded-full px-4 py-2 text-[13px] font-extrabold transition ${
                isFollowing
                  ? "bg-lavender text-[#374151] dark:bg-night-lavender dark:text-night-text"
                  : "bg-brand text-white"
              }`}
            >
              {isFollowing ? "Following" : "Follow"}
            </button>
          </div>
        );
      })}

      <p className="mt-[34px] text-xs leading-[1.9] text-[#c4b5d9]">
        About · Help · Privacy · Terms · Locations · Language
        <br />© 2026 Sharely
      </p>
    </aside>
  );
}

export default RightPanel;
