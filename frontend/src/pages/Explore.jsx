import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { samplePosts, sampleUsers } from "../data/sampleData";

// Explore page: upar search, neechay photos ki grid.
// Search mein naam likho to users bhi milte hain.
function Explore() {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [foundUsers, setFoundUsers] = useState([]);

  // Page khulne par explore posts mangta hai, khaali hon to sample dikhata hai.
  useEffect(() => {
    async function loadExplore() {
      try {
        const response = await api.get("/posts/explore");
        setPosts(response.data.posts.length > 0 ? response.data.posts : samplePosts);
      } catch (error) {
        setPosts(samplePosts);
      }
    }
    loadExplore();
  }, []);

  // Search likhne par backend se users dhoondta hai.
  // Backend na ho to sample users mein se dhoond leta hai.
  async function handleSearch(event) {
    const value = event.target.value;
    setSearch(value);
    if (!value.trim()) {
      setFoundUsers([]);
      return;
    }
    try {
      const response = await api.get("/users/search?q=" + value);
      setFoundUsers(response.data.users);
    } catch (error) {
      setFoundUsers(
        sampleUsers.filter((person) =>
          person.username.toLowerCase().includes(value.toLowerCase())
        )
      );
    }
  }

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="page-column">
        <input
          className="search-input"
          value={search}
          onChange={handleSearch}
          placeholder="Search creators, photography, reels, or tags..."
        />

        <div className="chip-row">
          <span className="chip active">For You</span>
          <span className="chip">Photography</span>
          <span className="chip">Architecture</span>
          <span className="chip">Travel</span>
          <span className="chip">Design</span>
          <span className="chip">Food &amp; Coffee</span>
        </div>

        {foundUsers.length > 0 && (
          <div className="card people-card">
            <b>People</b>
            {foundUsers.map((person) => (
              <Link key={person._id} to={"/profile/" + person.username} className="people-row">
                <img src={person.profilePic || "/images/image_1.jpg"} alt={person.username} />
                <div>
                  <div className="people-username">{person.username}</div>
                  <div className="people-subtitle">{person.fullName}</div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="explore-grid">
          {posts.map((post) =>
            post.type === "reel" && post.video ? (
              <Link
                className="explore-item explore-reel"
                key={post._id}
                to={"/reels?reel=" + post._id}
                onMouseEnter={(event) => {
                  const video = event.currentTarget.querySelector("video");
                  if (video) video.play().catch(() => {});
                }}
                onMouseLeave={(event) => {
                  const video = event.currentTarget.querySelector("video");
                  if (video) {
                    video.pause();
                    video.currentTime = 0;
                  }
                }}
              >
                <video
                  src={post.video}
                  poster={post.thumbnail || post.imageUrl}
                  muted
                  loop
                  playsInline
                  preload="metadata"
                />
                <span className="explore-reel-badge">▶ Reel</span>
                <div className="explore-overlay">
                  ♥ {post.likes?.length || 0} &nbsp; 👁 {post.views || 0} views
                </div>
              </Link>
            ) : (
              <div className="explore-item" key={post._id}>
                <img src={post.imageUrl} alt={post.caption} />
                <div className="explore-overlay">
                  ♥ {post.likes?.length || 0} &nbsp; Comment {post.comments?.length || 0}
                </div>
              </div>
            )
          )}
        </div>
      </main>
    </div>
  );
}

export default Explore;
