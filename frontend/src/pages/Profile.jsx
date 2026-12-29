import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { samplePosts, sampleUsers } from "../data/sampleData";

// Profile page dono ke liye hai: apni profile (/profile)
// aur doosre user ki profile (/profile/username) Follow button ke saath.
function Profile() {
  const { username } = useParams();
  const { user: me } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [tab, setTab] = useState("posts");
  const [following, setFollowing] = useState(false);
  const [requested, setRequested] = useState(false);
  const [showFollowList, setShowFollowList] = useState(null);

  const isMyProfile = !username || username === me?.username;

  // Page khulne par profile mangta hai. Backend khaali ho to sample profile dikhta hai.
  useEffect(() => {
    async function loadProfile() {
      const targetUsername = username || me?.username;
      try {
        const response = await api.get("/users/" + targetUsername);
        setProfile(response.data.user);
        setPosts(response.data.posts);
        setFollowing(
          response.data.user.followers?.some((id) => String(id) === String(me?._id))
        );
      } catch (error) {
        const sample =
          sampleUsers.find((person) => person.username === targetUsername) || sampleUsers[1];
        setProfile(isMyProfile ? { ...sample, ...me, followers: sample.followers, following: sample.following } : sample);
        setPosts(samplePosts.filter((post) => post.user.username === sample.username));
      }
    }
    if (me) loadProfile();
  }, [username, me]);

  // Follow/Unfollow button backend ko bata deta hai.
  // Private account ho to backend request bhejta hai, button "Requested" ban jata hai.
  async function toggleFollow() {
    try {
      if (following) {
        await api.post("/users/" + profile._id + "/unfollow");
        setFollowing(false);
      } else {
        const response = await api.post("/users/" + profile._id + "/follow");
        if (response.data.requested) setRequested(true);
        else setFollowing(true);
      }
    } catch (error) {
      setFollowing(!following);
    }
  }

  if (!profile) {
    return (
      <div className="app-layout">
        <Sidebar />
        <main className="page-column"><p className="loading-text">Profile load ho rahi hai...</p></main>
      </div>
    );
  }

  const visiblePosts = posts.filter((post) =>
    tab === "reels" ? post.type === "reel" : tab === "posts" ? post.type === "post" : true
  );

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="page-column profile-page">
        <div className="profile-head">
          <div className="profile-ring">
            <img src={profile.profilePic || "/images/image_1.jpg"} alt={profile.username} />
          </div>

          <div className="profile-info">
            <div className="profile-actions">
              <span className="profile-username">@{profile.username}</span>
              {isMyProfile ? (
                <>
                  <Link to="/edit-profile" className="pill-button light">Edit Profile</Link>
                  <button className="pill-button light">Share Profile</button>
                </>
              ) : (
                <>
                  <button className="pill-button gradient" onClick={toggleFollow}>
                    {requested ? "Requested" : following ? "Following" : "Follow"}
                  </button>
                  <Link to="/messages" className="pill-button light">Message</Link>
                </>
              )}
            </div>

            <div className="profile-stats">
              <span><b>{posts.length}</b> posts</span>
              <button onClick={() => setShowFollowList("followers")}>
                <b>{profile.followers?.length || 0}</b> followers
              </button>
              <button onClick={() => setShowFollowList("following")}>
                <b>{profile.following?.length || 0}</b> following
              </button>
            </div>

            <p className="profile-bio">
              <b>{profile.fullName}</b>
              {profile.isVerified && <span className="verified-badge">✓</span>}
              <br />
              {profile.bio}
              {profile.website && (
                <>
                  <br />
                  <a href="#">{profile.website}</a>
                </>
              )}
            </p>
          </div>
        </div>

        {showFollowList && (
          <div className="card people-card">
            <div className="people-head">
              <b>{showFollowList === "followers" ? "Followers" : "Following"}</b>
              <button onClick={() => setShowFollowList(null)}>Close</button>
            </div>
            {sampleUsers.slice(0, 3).map((person) => (
              <Link key={person._id} to={"/profile/" + person.username} className="people-row">
                <img src={person.profilePic} alt={person.username} />
                <div>
                  <div className="people-username">{person.username}</div>
                  <div className="people-subtitle">{person.fullName}</div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="profile-tabs">
          <button className={tab === "posts" ? "active" : ""} onClick={() => setTab("posts")}>Posts</button>
          <button className={tab === "reels" ? "active" : ""} onClick={() => setTab("reels")}>Reels</button>
          <button className={tab === "saved" ? "active" : ""} onClick={() => setTab("saved")}>Saved</button>
        </div>

        <div className="profile-grid">
          {visiblePosts.map((post) =>
            post.type === "reel" ? (
              <Link
                key={post._id}
                to={"/reels?reel=" + post._id}
                className="profile-reel-tile"
              >
                <img src={post.thumbnail || post.imageUrl} alt={post.caption} />
                <span className="profile-reel-play">▶</span>
                <span className="profile-reel-views">
                  👁 {post.views >= 1000 ? (post.views / 1000).toFixed(1) + "K" : post.views || 0}
                </span>
              </Link>
            ) : (
              <img key={post._id} src={post.imageUrl} alt={post.caption} />
            )
          )}
          {visiblePosts.length === 0 && <p className="muted-text">Abhi kuch nahi hai yahan.</p>}
        </div>
      </main>
    </div>
  );
}

export default Profile;
