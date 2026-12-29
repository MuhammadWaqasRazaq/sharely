import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { sampleUsers } from "../data/sampleData";

// RightPanel home ke right side wala hissa hai:
// apni profile aur Suggested users Follow button ke saath.
function RightPanel() {
  const { user } = useAuth();
  const [suggested, setSuggested] = useState([]);
  const [followingIds, setFollowingIds] = useState([]);

  // Page khulne par backend se suggested users mangta hai.
  // Backend khaali ho to sample users dikha deta hai taake UI bhara lage.
  useEffect(() => {
    async function loadSuggested() {
      try {
        const response = await api.get("/users/suggested");
        if (response.data.users.length > 0) {
          setSuggested(response.data.users);
        } else {
          setSuggested(sampleUsers.slice(1));
        }
      } catch (error) {
        setSuggested(sampleUsers.slice(1));
      }
    }
    loadSuggested();
  }, []);

  // Follow/Unfollow button: UI foran badalta hai, backend ko bhi bata deta hai.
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
    <aside className="right-panel">
      <div className="right-user">
        <img src={user?.profilePic || "/images/image_1.jpg"} alt={user?.fullName} />
        <div>
          <div style={{ fontWeight: 800, fontSize: 14 }}>{user?.fullName}</div>
          <div style={{ color: "#6b7280", fontSize: 13 }}>@{user?.username}</div>
        </div>
        <a className="switch" href="#">Switch</a>
      </div>

      <div className="suggested-head">
        <b>Suggested for you</b>
        <span>See All</span>
      </div>

      {suggested.map((person) => (
        <div className="suggested-row" key={person._id}>
          <img src={person.profilePic || "/images/image_1.jpg"} alt={person.username} />
          <div>
            <div className="username">
              <Link to={"/profile/" + person.username} className="username-link">
                {person.username}
              </Link>
            </div>
            <div className="subtitle">Suggested for you</div>
          </div>
          <button
            className={followingIds.includes(person._id) ? "follow-button following" : "follow-button"}
            onClick={() => toggleFollow(person)}
          >
            {followingIds.includes(person._id) ? "Following" : "Follow"}
          </button>
        </div>
      ))}

      <p className="right-footer">
        About · Help · Privacy · Terms · Locations · Language
        <br />© 2026 Sharely
      </p>
    </aside>
  );
}

export default RightPanel;
