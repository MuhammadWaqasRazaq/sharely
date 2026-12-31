import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import PostDetailModal from "../components/PostDetailModal";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { samplePosts, sampleUsers } from "../data/sampleData";
import { btnPillGradient, btnPillLight, cardClass, pageColumn } from "../ui";

// Profile page dono ke liye hai: apni profile (/profile)
// aur doosre user ki profile (/profile/username) Follow button ke saath.
// Bari screen par photo left aur info right; mobile par sab center mein upar-neeche.

// Profile page ki apni choti styles.
const profileGrid = "mt-[18px] grid grid-cols-3 gap-3.5 max-md:gap-2.5 max-[520px]:gap-1.5";
const gridImage = "aspect-square w-full rounded-[18px] object-cover max-md:rounded-[14px] max-[520px]:rounded-[10px]";
const tabBase = "-mt-px border-t-2 px-1 py-[15px] text-sm font-bold max-[520px]:text-[13.5px]";

function Profile() {
  const { username } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const postParam = searchParams.get("post");
  const { user: me } = useAuth();
  const [profile, setProfile] = useState(null);
  const [posts, setPosts] = useState([]);
  const [tab, setTab] = useState("posts");
  const [following, setFollowing] = useState(false);
  const [requested, setRequested] = useState(false);
  const [showFollowList, setShowFollowList] = useState(null);
  const [followUsers, setFollowUsers] = useState([]);
  const [followListLoading, setFollowListLoading] = useState(false);
  const [selectedPostId, setSelectedPostId] = useState(null);
  const [savedPosts, setSavedPosts] = useState([]);
  const [savedLoading, setSavedLoading] = useState(false);

  const isMyProfile = !username || username === me?.username;

  // If a post id is in the URL (e.g. coming from an Explore tile), open it.
  useEffect(() => {
    if (postParam) setSelectedPostId(postParam);
  }, [postParam]);

  // Open a post from the profile grid and mirror it in the URL.
  function openPost(postId) {
    setSelectedPostId(postId);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.set("post", postId);
      return next;
    });
  }

  // Close the post modal and remove ?post from the URL.
  function closePost() {
    setSelectedPostId(null);
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev);
      next.delete("post");
      return next;
    });
  }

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

  // Fetch the real followers/following list from the backend when it is opened.
  useEffect(() => {
    if (!showFollowList || !profile?.username) return;
    let cancelled = false;

    async function loadFollowList() {
      setFollowListLoading(true);
      try {
        const response = await api.get(
          "/users/" + profile.username + "/" + showFollowList
        );
        if (!cancelled) setFollowUsers(response.data.users || []);
      } catch (error) {
        if (!cancelled) setFollowUsers([]);
      } finally {
        if (!cancelled) setFollowListLoading(false);
      }
    }

    loadFollowList();
    return () => {
      cancelled = true;
    };
  }, [showFollowList, profile?.username]);

  // Load my saved posts whenever the Saved tab is opened.
  useEffect(() => {
    if (tab !== "saved" || !isMyProfile) return;
    let cancelled = false;

    async function loadSaved() {
      setSavedLoading(true);
      try {
        const response = await api.get("/users/saved");
        if (!cancelled) setSavedPosts(response.data.posts || []);
      } catch (error) {
        if (!cancelled) setSavedPosts([]);
      } finally {
        if (!cancelled) setSavedLoading(false);
      }
    }

    loadSaved();
    return () => {
      cancelled = true;
    };
  }, [tab, isMyProfile]);

  // Follow/Unfollow button backend ko bata deta hai.
  // Private account ho to backend request bhejta hai, button "Requested" ban jata hai.
  async function toggleFollow() {
    try {
      if (following) {
        await api.post("/users/" + profile._id + "/unfollow");
        setFollowing(false);
        setProfile((prev) => ({
          ...prev,
          followers: (prev.followers || []).filter(
            (id) => String(id) !== String(me?._id)
          ),
        }));
      } else {
        const response = await api.post("/users/" + profile._id + "/follow");
        if (response.data.requested) setRequested(true);
        else {
          setFollowing(true);
          setProfile((prev) => ({
            ...prev,
            followers: [
              ...(prev.followers || []).filter(
                (id) => String(id) !== String(me?._id)
              ),
              me?._id,
            ],
          }));
        }
      }
    } catch (error) {
      setFollowing(!following);
    }
  }

  if (!profile) {
    return (
      <AppLayout>
        <main className={pageColumn}>
          <p className="p-10 text-center max-md:p-7">Profile load ho rahi hai...</p>
        </main>
      </AppLayout>
    );
  }

  const visiblePosts =
    tab === "saved"
      ? savedPosts
      : posts.filter((post) =>
          tab === "reels" ? post.type === "reel" : post.type === "post"
        );

  return (
    <AppLayout>
      <main className="mx-auto w-full max-w-[980px] flex-1 p-8 max-lg:p-6 max-md:p-4 max-[520px]:p-3">
        {/* Upar wala hissa: photo + naam/stats/bio */}
        <div className="flex items-start gap-11 px-2.5 pb-6 pt-2 max-md:flex-col max-md:items-center max-md:gap-[18px] max-md:px-0 max-md:pb-[18px] max-md:text-center">
          <div className="h-[150px] w-[150px] flex-none rounded-full bg-gradient-to-br from-brand to-coral p-1 max-lg:h-[120px] max-lg:w-[120px] max-md:h-[104px] max-md:w-[104px] max-[520px]:h-[88px] max-[520px]:w-[88px]">
            <img
              src={profile.profilePic || "/images/image_1.jpg"}
              alt={profile.username}
              className="h-full w-full rounded-full border-4 border-white object-cover dark:border-night-card"
            />
          </div>

          <div className="min-w-0 flex-1 max-md:w-full">
            <div className="flex flex-wrap items-center gap-3 max-md:justify-center">
              <span className="font-display text-[22px] font-extrabold max-[520px]:text-[19px]">
                @{profile.username}
              </span>
              {isMyProfile ? (
                <>
                  <Link to="/edit-profile" className={btnPillLight}>Edit Profile</Link>
                  <button className={btnPillLight}>Share Profile</button>
                </>
              ) : (
                <>
                  <button className={btnPillGradient} onClick={toggleFollow}>
                    {requested ? "Requested" : following ? "Following" : "Follow"}
                  </button>
                  <Link to={"/messages?user=" + profile.username} className={btnPillLight}>Message</Link>
                </>
              )}
            </div>

            <div className="mt-5 flex gap-[38px] text-[15px] max-md:flex-wrap max-md:justify-center max-md:gap-[22px] max-[520px]:gap-4 max-[520px]:text-sm">
              <span><b>{posts.length}</b> posts</span>
              <button className="bg-transparent p-0" onClick={() => setShowFollowList("followers")}>
                <b>{profile.followers?.length || 0}</b> followers
              </button>
              <button className="bg-transparent p-0" onClick={() => setShowFollowList("following")}>
                <b>{profile.following?.length || 0}</b> following
              </button>
            </div>

            <p className="mt-[18px] text-[14.5px] leading-[1.6] max-md:mt-3.5">
              <b>{profile.fullName}</b>
              {profile.isVerified && (
                <span className="ml-1.5 inline-flex h-[17px] w-[17px] items-center justify-center rounded-full bg-brand text-[11px] text-white">
                  ✓
                </span>
              )}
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

        {/* Followers / Following list (click par khulti hai) */}
        {showFollowList && (
          <div className={`${cardClass} mb-[22px] p-5 max-[520px]:rounded-[18px] max-[520px]:p-3.5`}>
            <div className="mb-2 flex items-center justify-between">
              <b>{showFollowList === "followers" ? "Followers" : "Following"}</b>
              <button
                className="rounded-full bg-lavender px-3.5 py-[7px] font-extrabold text-brand dark:bg-night-lavender"
                onClick={() => setShowFollowList(null)}
              >
                Close
              </button>
            </div>
            {followListLoading && (
              <p className="py-3 text-sm text-muted dark:text-night-muted">Loading...</p>
            )}
            {!followListLoading && followUsers.length === 0 && (
              <p className="py-3 text-sm text-muted dark:text-night-muted">
                {showFollowList === "followers" ? "No followers yet." : "Not following anyone yet."}
              </p>
            )}
            {!followListLoading && followUsers.map((person) => (
              <Link
                key={person._id}
                to={"/profile/" + person.username}
                className="flex flex-wrap items-center gap-3 py-[11px] text-ink dark:text-night-text"
              >
                <img
                  src={person.profilePic || "/images/image_1.jpg"}
                  alt={person.username}
                  className="h-11 w-11 rounded-full object-cover"
                />
                <div>
                  <div className="text-[14.5px] font-extrabold">{person.username}</div>
                  <div className="text-[12.5px] text-[#9ca3af]">{person.fullName}</div>
                </div>
              </Link>
            ))}
          </div>
        )}

        {/* Posts / Reels / Saved tabs */}
        <div className="flex justify-center gap-11 border-t border-line max-[520px]:gap-4">
          <button
            className={`${tabBase} ${tab === "posts" ? "border-brand text-brand" : "border-transparent text-muted dark:text-night-muted"}`}
            onClick={() => setTab("posts")}
          >
            Posts
          </button>
          <button
            className={`${tabBase} ${tab === "reels" ? "border-brand text-brand" : "border-transparent text-muted dark:text-night-muted"}`}
            onClick={() => setTab("reels")}
          >
            Reels
          </button>
          {isMyProfile && (
            <button
              className={`${tabBase} ${tab === "saved" ? "border-brand text-brand" : "border-transparent text-muted dark:text-night-muted"}`}
              onClick={() => setTab("saved")}
            >
              Saved
            </button>
          )}
        </div>

        <div className={profileGrid}>
          {visiblePosts.map((post) =>
            post.type === "reel" ? (
              <Link
                key={post._id}
                to={"/reels?reel=" + post._id}
                className="relative block overflow-hidden rounded-[18px] max-md:rounded-[14px] max-[520px]:rounded-[10px]"
              >
                <img src={post.thumbnail || post.imageUrl} alt={post.caption} className={gridImage} />
                <span className="absolute right-3 top-2.5 text-[17px] text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.6)]">▶</span>
                <span className="absolute bottom-2.5 left-3 text-[13px] font-extrabold text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.65)]">
                  👁 {post.views >= 1000 ? (post.views / 1000).toFixed(1) + "K" : post.views || 0}
                </span>
              </Link>
            ) : (
              <button
                key={post._id}
                type="button"
                className="block w-full cursor-pointer overflow-hidden rounded-[18px] max-md:rounded-[14px] max-[520px]:rounded-[10px]"
                onClick={() => openPost(post._id)}
              >
                <img src={post.imageUrl} alt={post.caption} className={gridImage} />
              </button>
            )
          )}
          {visiblePosts.length === 0 && (
            <p className="text-sm text-muted dark:text-night-muted">
              {tab === "saved"
                ? savedLoading
                  ? "Loading saved posts..."
                  : "No saved posts yet."
                : "No posts to show."}
            </p>
          )}
        </div>

        {selectedPostId && (
          <PostDetailModal
            postId={selectedPostId}
            fallbackPost={[...posts, ...savedPosts].find(
              (post) => String(post._id) === String(selectedPostId)
            )}
            profileUser={profile}
            onClose={closePost}
          />
        )}
      </main>
    </AppLayout>
  );
}

export default Profile;
