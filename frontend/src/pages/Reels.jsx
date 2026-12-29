import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { samplePosts } from "../data/sampleData";

// Reels page: asal video player, Instagram reels jaisa.
// - Har reel poori screen jitni unchi hai, scroll karne par agli reel
//   snap hokar rukti hai (scroll-snap CSS mein hai).
// - Jo reel screen par hai sirf wahi chalti hai, baaki ruk jati hain.
//   Yeh IntersectionObserver se pata chalta hai.
// - Video pehle muted chalti hai (browser ka rule hai), speaker button
//   se awaaz on hoti hai. Tap = play/pause, double tap = like.
function Reels() {
  const { user: me } = useAuth();
  const [searchParams] = useSearchParams();
  const [reels, setReels] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [paused, setPaused] = useState(false);
  const [progress, setProgress] = useState(0);
  const [likedIds, setLikedIds] = useState([]);
  const [savedIds, setSavedIds] = useState([]);
  const [followingIds, setFollowingIds] = useState([]);
  const [heartId, setHeartId] = useState(null);
  const [commentsFor, setCommentsFor] = useState(null);
  const [commentText, setCommentText] = useState("");
  const [toast, setToast] = useState("");

  const listRef = useRef(null);
  const videoRefs = useRef({});
  const viewedIds = useRef(new Set());
  const tapTimer = useRef(null);

  // Page khulne par video reels mangta hai, khaali hon to sample reels.
  // Profile se aaye hon to ?reel=id wali reel se shuru karta hai.
  useEffect(() => {
    async function loadReels() {
      let list = [];
      try {
        const response = await api.get("/posts/reels");
        list = response.data.posts;
      } catch (error) {
        list = [];
      }
      if (!list || list.length === 0) {
        list = samplePosts.filter((post) => post.type === "reel" && post.video);
      }
      setReels(list);
      setLikedIds(
        list
          .filter((reel) => reel.likes?.some((id) => String(id) === String(me?._id)))
          .map((reel) => reel._id)
      );
      setFollowingIds((me?.following || []).map(String));

      const startId = searchParams.get("reel");
      const startIndex = startId ? list.findIndex((reel) => reel._id === startId) : -1;
      if (startIndex > 0) {
        setActiveIndex(startIndex);
        setTimeout(() => scrollToReel(startIndex, "auto"), 100);
      }
    }
    loadReels();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Konsi reel screen par hai, IntersectionObserver batata hai.
  // Jab reel 60% se zyada dikhe, wahi active ban jati hai.
  useEffect(() => {
    if (!listRef.current || reels.length === 0) return;
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            setActiveIndex(Number(entry.target.dataset.index));
          }
        });
      },
      { root: listRef.current, threshold: 0.6 }
    );
    listRef.current.querySelectorAll(".reel-screen").forEach((el) => observer.observe(el));
    return () => observer.disconnect();
  }, [reels]);

  // Active reel chalao, baaki sab roko. Aik waqt mein aik hi video.
  // Reel pehli dafa screen par aaye to views bhi barhao.
  useEffect(() => {
    Object.entries(videoRefs.current).forEach(([index, video]) => {
      if (!video) return;
      if (Number(index) === activeIndex) {
        video.muted = muted;
        if (!paused) video.play().catch(() => {});
      } else {
        video.pause();
      }
    });
    setProgress(0);

    const reel = reels[activeIndex];
    if (reel && !viewedIds.current.has(reel._id)) {
      viewedIds.current.add(reel._id);
      setReels((old) =>
        old.map((item) =>
          item._id === reel._id ? { ...item, views: (item.views || 0) + 1 } : item
        )
      );
      api.post("/posts/" + reel._id + "/view").catch(() => {
        // Sample reel par view sirf screen par barhta hai.
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, reels.length]);

  // Mute/unmute sab videos par lago.
  useEffect(() => {
    Object.values(videoRefs.current).forEach((video) => {
      if (video) video.muted = muted;
    });
  }, [muted]);

  // Keyboard ke up/down arrow se agli/pichli reel.
  useEffect(() => {
    function onKey(event) {
      if (event.key === "ArrowDown") scrollToReel(activeIndex + 1);
      if (event.key === "ArrowUp") scrollToReel(activeIndex - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, reels.length]);

  // Kisi reel tak scroll karne ka function, up/down button bhi yahi use karte hain.
  function scrollToReel(index, behavior) {
    if (index < 0 || index >= reels.length) return;
    const el = listRef.current?.querySelector('[data-index="' + index + '"]');
    if (el) el.scrollIntoView({ behavior: behavior || "smooth" });
  }

  // Choti si khabar neechay dikhana, maslan "Link copy ho gaya".
  function showToast(text) {
    setToast(text);
    setTimeout(() => setToast(""), 2200);
  }

  // Like lagana ya hatana. Double tap par sirf like lagta hai, hat-ta nahi.
  async function toggleLike(reel, onlyLike) {
    const alreadyLiked = likedIds.includes(reel._id);
    if (onlyLike && alreadyLiked) return;
    setLikedIds(alreadyLiked ? likedIds.filter((id) => id !== reel._id) : [...likedIds, reel._id]);
    setReels((old) =>
      old.map((item) =>
        item._id === reel._id
          ? { ...item, likes: [...(item.likes || []), ...(alreadyLiked ? [] : ["me"])] }
          : item
      )
    );
    try {
      await api.post("/posts/" + reel._id + "/like");
    } catch (error) {
      // Sample reel par sirf UI badalta hai.
    }
  }

  // Video par tap: thora intezaar karke play/pause, taake double tap
  // pehchana ja sake. Double tap par dil wala animation aur like.
  function handleTap(reel, index) {
    if (tapTimer.current) {
      clearTimeout(tapTimer.current);
      tapTimer.current = null;
      setHeartId(reel._id);
      setTimeout(() => setHeartId(null), 800);
      toggleLike(reel, true);
      return;
    }
    tapTimer.current = setTimeout(() => {
      tapTimer.current = null;
      const video = videoRefs.current[index];
      if (!video) return;
      if (video.paused) {
        video.play().catch(() => {});
        setPaused(false);
      } else {
        video.pause();
        setPaused(true);
      }
    }, 260);
  }

  // Save karna ya hatana.
  async function toggleSave(reel) {
    const alreadySaved = savedIds.includes(reel._id);
    setSavedIds(alreadySaved ? savedIds.filter((id) => id !== reel._id) : [...savedIds, reel._id]);
    showToast(alreadySaved ? "Saved se hat gayi" : "Reel save ho gayi");
    try {
      await api.post("/posts/" + reel._id + "/save");
    } catch (error) {
      // Sample reel par sirf UI badalta hai.
    }
  }

  // Share: link copy karo aur share count bhi barhao.
  async function shareReel(reel) {
    const link = window.location.origin + "/reels?reel=" + reel._id;
    try {
      await navigator.clipboard.writeText(link);
      showToast("Reel ka link copy ho gaya");
    } catch (error) {
      showToast(link);
    }
    try {
      await api.post("/posts/" + reel._id + "/share");
    } catch (error) {
      // Sample reel par count sirf backend mein nahi barhta.
    }
  }

  // Reel walay user ko follow/unfollow karna.
  async function toggleFollow(reel) {
    const userId = String(reel.user?._id);
    const alreadyFollowing = followingIds.includes(userId);
    setFollowingIds(
      alreadyFollowing
        ? followingIds.filter((id) => id !== userId)
        : [...followingIds, userId]
    );
    try {
      await api.post("/users/" + userId + (alreadyFollowing ? "/unfollow" : "/follow"));
    } catch (error) {
      // Sample user par sirf UI badalta hai.
    }
  }

  // Comments panel mein naya comment bhejna.
  async function addComment(reel) {
    if (!commentText.trim()) return;
    const text = commentText;
    setCommentText("");
    const newComment = {
      _id: "temp-" + Date.now(),
      user: { username: me?.username || "you", profilePic: me?.profilePic },
      text,
    };
    setReels((old) =>
      old.map((item) =>
        item._id === reel._id
          ? { ...item, comments: [...(item.comments || []), newComment] }
          : item
      )
    );
    try {
      await api.post("/posts/" + reel._id + "/comments", { text });
    } catch (error) {
      // Sample reel par comment sirf screen par rehta hai.
    }
  }

  // Views ko choti shakal mein likhna, maslan 1240 -> 1.2K.
  function formatCount(number) {
    if (!number) return "0";
    if (number >= 1000000) return (number / 1000000).toFixed(1) + "M";
    if (number >= 1000) return (number / 1000).toFixed(1) + "K";
    return String(number);
  }

  const activeReel = reels[activeIndex];

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="reels-main">
        <div className="reels-scroll" ref={listRef}>
          {reels.map((reel, index) => {
            const liked = likedIds.includes(reel._id);
            const saved = savedIds.includes(reel._id);
            const isMine = String(reel.user?._id) === String(me?._id);
            const following = followingIds.includes(String(reel.user?._id));
            return (
              <section className="reel-screen" data-index={index} key={reel._id}>
                <div className="reel-player-wrap">
                  <div className="reel-player" onClick={() => handleTap(reel, index)}>
                    {reel.video ? (
                      <video
                        ref={(el) => {
                          videoRefs.current[index] = el;
                        }}
                        src={reel.video}
                        poster={reel.thumbnail || reel.imageUrl}
                        loop
                        muted={muted}
                        playsInline
                        preload={Math.abs(index - activeIndex) <= 1 ? "auto" : "metadata"}
                        onTimeUpdate={(event) => {
                          if (index === activeIndex && event.target.duration) {
                            setProgress(
                              (event.target.currentTime / event.target.duration) * 100
                            );
                          }
                        }}
                      />
                    ) : (
                      <img src={reel.thumbnail || reel.imageUrl} alt={reel.caption} />
                    )}

                    {heartId === reel._id && <div className="heart-burst reel-heart">♥</div>}
                    {index === activeIndex && paused && (
                      <div className="reel-paused-icon">▶</div>
                    )}

                    <button
                      className="reel-mute"
                      onClick={(event) => {
                        event.stopPropagation();
                        setMuted(!muted);
                      }}
                    >
                      {muted ? "🔇" : "🔊"}
                    </button>

                    <div className="reel-overlay">
                      <div className="reel-user-row">
                        <Link
                          to={"/profile/" + reel.user?.username}
                          onClick={(event) => event.stopPropagation()}
                        >
                          <img
                            className="reel-avatar"
                            src={reel.user?.profilePic || "/images/image_1.jpg"}
                            alt={reel.user?.username}
                          />
                        </Link>
                        <Link
                          className="reel-username"
                          to={"/profile/" + reel.user?.username}
                          onClick={(event) => event.stopPropagation()}
                        >
                          @{reel.user?.username}
                        </Link>
                        {!isMine && (
                          <button
                            className="reel-follow"
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleFollow(reel);
                            }}
                          >
                            {following ? "Following" : "Follow"}
                          </button>
                        )}
                      </div>
                      <p className="reel-caption">{reel.caption}</p>
                      <p className="reel-meta">
                        ♪ Original audio{reel.location ? " · " + reel.location : ""} · 👁{" "}
                        {formatCount(reel.views)} views
                      </p>
                    </div>

                    {index === activeIndex && (
                      <div className="reel-progress">
                        <div style={{ width: progress + "%" }} />
                      </div>
                    )}
                  </div>

                  <div className="reel-side-actions">
                    <button
                      className={liked ? "reel-action liked" : "reel-action"}
                      onClick={() => toggleLike(reel)}
                    >
                      ♥<span>{formatCount(reel.likes?.length || 0)}</span>
                    </button>
                    <button
                      className="reel-action"
                      onClick={() =>
                        setCommentsFor(commentsFor === reel._id ? null : reel._id)
                      }
                    >
                      💬<span>{formatCount(reel.comments?.length || 0)}</span>
                    </button>
                    <button className="reel-action" onClick={() => shareReel(reel)}>
                      ↗<span>{formatCount(reel.shares || 0)}</span>
                    </button>
                    <button
                      className={saved ? "reel-action liked" : "reel-action"}
                      onClick={() => toggleSave(reel)}
                    >
                      🔖<span>{saved ? "Saved" : "Save"}</span>
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
          {reels.length === 0 && <p className="loading-text">Reels load ho rahi hain...</p>}
        </div>

        <div className="reel-nav reel-nav-fixed">
          <button onClick={() => scrollToReel(activeIndex - 1)} disabled={activeIndex === 0}>
            ↑
          </button>
          <button
            onClick={() => scrollToReel(activeIndex + 1)}
            disabled={activeIndex >= reels.length - 1}
          >
            ↓
          </button>
        </div>

        {activeReel && commentsFor === activeReel._id && (
          <aside className="reel-comments">
            <div className="reel-comments-head">
              <b>Comments</b>
              <button onClick={() => setCommentsFor(null)}>✕</button>
            </div>
            <div className="reel-comments-list">
              {(activeReel.comments || []).map((comment) => (
                <div className="reel-comment" key={comment._id}>
                  <img
                    src={comment.user?.profilePic || "/images/image_1.jpg"}
                    alt={comment.user?.username}
                  />
                  <p>
                    <b>{comment.user?.username}</b> {comment.text}
                  </p>
                </div>
              ))}
              {(activeReel.comments || []).length === 0 && (
                <p className="muted-text">Pehla comment tum karo.</p>
              )}
            </div>
            <form
              className="reel-comment-form"
              onSubmit={(event) => {
                event.preventDefault();
                addComment(activeReel);
              }}
            >
              <input
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder="Comment likho..."
              />
              <button type="submit">Post</button>
            </form>
          </aside>
        )}

        {toast && <div className="live-toast">{toast}</div>}
      </main>
    </div>
  );
}

export default Reels;
