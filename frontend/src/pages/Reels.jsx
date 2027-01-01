import { useEffect, useRef, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { samplePosts } from "../data/sampleData";

// Reels page: a full video player, similar to Instagram reels.
// - Each reel is as tall as the full screen; scrolling snaps
//   to the next reel (using Tailwind scroll-snap classes).
// - Only the reel currently on screen plays; the rest pause.
//   This is detected via IntersectionObserver.
// - Videos start muted (browser rule); the speaker button
//   turns sound on. Tap = play/pause, double tap = like.
// - On large screens, actions sit beside the video and comments open in a right-side panel;
//   on mobile, actions overlay the video and comments become a bottom sheet.

// Small repeated styles for reels.
const reelActionBase =
  "flex flex-col items-center gap-[3px] rounded-2xl border border-line bg-white px-2.5 py-3 text-[13px] font-extrabold dark:border-night-line dark:bg-night-card dark:text-night-text " +
  "max-md:min-w-[46px] max-md:rounded-[14px] max-md:border-white/20 max-md:bg-black/45 max-md:px-[7px] max-md:py-[9px] max-md:text-xs";
const reelActionCount =
  "text-xs text-muted dark:text-night-muted max-md:text-[11px] max-md:text-white/90";
const PAGE_SIZE = 10;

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
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);

  const listRef = useRef(null);
  const videoRefs = useRef({});
  const viewedIds = useRef(new Set());
  const tapTimer = useRef(null);

  // Fetches video reels when the page opens, falling back to sample reels if empty.
  // If arriving from a profile, starts at the reel specified by ?reel=id.
  useEffect(() => {
    async function loadReels() {
      let list = [];
      let pageData = null;
      try {
        const response = await api.get("/posts/reels", { params: { limit: PAGE_SIZE } });
        list = response.data.posts;
        pageData = response.data;
      } catch (error) {
        list = [];
      }
      if (!list || list.length === 0) {
        list = samplePosts.filter((post) => post.type === "reel" && post.video);
      }
      setReels(list);
      setNextCursor(pageData?.nextCursor || null);
      setHasMore(Boolean(pageData?.hasMore));
      setLikedIds(
        list
          .filter((reel) => reel.likes?.some((id) => String(id) === String(me?._id)))
          .map((reel) => reel._id)
      );
      setSavedIds(list.filter((reel) => reel.saved).map((reel) => reel._id));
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

  // The next page of reels loads when nearing the end.
  async function loadMoreReels() {
    if (loadingMore || !hasMore || !nextCursor) return;
    setLoadingMore(true);
    setLoadMoreError(false);
    try {
      const response = await api.get("/posts/reels", {
        params: { limit: PAGE_SIZE, cursor: nextCursor },
      });
      const incoming = response.data.posts || [];
      setReels((old) => {
        const seen = new Set(old.map((reel) => String(reel._id)));
        return [...old, ...incoming.filter((reel) => !seen.has(String(reel._id)))];
      });
      setLikedIds((old) => [
        ...new Set([
          ...old,
          ...incoming
            .filter((reel) => reel.likes?.some((id) => String(id) === String(me?._id)))
            .map((reel) => reel._id),
        ]),
      ]);
      setSavedIds((old) => [
        ...new Set([...old, ...incoming.filter((reel) => reel.saved).map((reel) => reel._id)]),
      ]);
      setNextCursor(response.data.nextCursor || null);
      setHasMore(Boolean(response.data.hasMore));
    } catch (error) {
      setLoadMoreError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  useEffect(() => {
    if (!hasMore || loadingMore || !nextCursor || loadMoreError) return;
    if (reels.length > 0 && activeIndex >= reels.length - 2) {
      loadMoreReels();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, reels.length, hasMore, loadingMore, nextCursor, loadMoreError]);

  // IntersectionObserver determines which reel is on screen.
  // When a reel is more than 60% visible, it becomes active.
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

  // Play the active reel and pause the rest. Only one video at a time.
  // Increment views the first time a reel appears on screen.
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
        // Views on sample reels only increment on screen.
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, reels.length]);

  // Apply mute/unmute to all videos.
  useEffect(() => {
    Object.values(videoRefs.current).forEach((video) => {
      if (video) video.muted = muted;
    });
  }, [muted]);

  // Keyboard up/down arrows move to the next/previous reel.
  useEffect(() => {
    function onKey(event) {
      if (event.key === "ArrowDown") scrollToReel(activeIndex + 1);
      if (event.key === "ArrowUp") scrollToReel(activeIndex - 1);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeIndex, reels.length]);

  // Function to scroll to a given reel; the up/down buttons use it too.
  function scrollToReel(index, behavior) {
    if (index < 0 || index >= reels.length) return;
    const el = listRef.current?.querySelector('[data-index="' + index + '"]');
    if (el) el.scrollIntoView({ behavior: behavior || "smooth" });
  }

  // Show a small notification at the bottom, e.g. "Link copied".
  function showToast(text) {
    setToast(text);
    setTimeout(() => setToast(""), 2200);
  }

  // Like or unlike. Double tap only likes; it never unlikes.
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
      // On sample reels only the UI changes.
    }
  }

  // Tapping the video: waits briefly before play/pause so double tap
  // can be detected. Double tap shows the heart animation and likes.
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

  // Save or unsave.
  async function toggleSave(reel) {
    const alreadySaved = savedIds.includes(reel._id);
    setSavedIds(alreadySaved ? savedIds.filter((id) => id !== reel._id) : [...savedIds, reel._id]);
    showToast(alreadySaved ? "Saved se hat gayi" : "Reel save ho gayi");
    try {
      await api.post("/posts/" + reel._id + "/save");
    } catch (error) {
      // On sample reels only the UI changes.
    }
  }

  // Share: copy the link and increment the share count too.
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
      // For sample reels the count only increments locally, not on the backend.
    }
  }

  // Follow/unfollow the user who posted the reel.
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
      // For sample users only the UI changes.
    }
  }

  // Send a new comment from the comments panel.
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
      // Comments on sample reels exist only on screen.
    }
  }

  // Format view counts compactly, e.g. 1240 -> 1.2K.
  function formatCount(number) {
    if (!number) return "0";
    if (number >= 1000000) return (number / 1000000).toFixed(1) + "M";
    if (number >= 1000) return (number / 1000).toFixed(1) + "K";
    return String(number);
  }

  const activeReel = reels[activeIndex];

  return (
    <AppLayout>
      <main className="relative min-w-0 flex-1">
        <div
          className="no-scrollbar h-screen snap-y snap-mandatory overflow-y-auto max-md:h-[calc(100dvh-118px)]"
          ref={listRef}
        >
          {reels.map((reel, index) => {
            const liked = likedIds.includes(reel._id);
            const saved = savedIds.includes(reel._id);
            const isMine = String(reel.user?._id) === String(me?._id);
            const following = followingIds.includes(String(reel.user?._id));
            return (
              <section
                className="reel-screen flex h-screen snap-start snap-always items-center justify-center py-[18px] max-md:h-[calc(100dvh-118px)] max-md:p-3"
                data-index={index}
                key={reel._id}
              >
                <div className="relative flex items-end gap-4 max-md:w-full max-md:max-w-[430px] max-md:items-center max-md:justify-center">
                  {/* The video and the overlay on top of it */}
                  <div
                    className="relative aspect-[9/16] max-h-[calc(100vh-36px)] w-[min(420px,92vw)] flex-none cursor-pointer overflow-hidden rounded-3xl bg-black max-md:max-h-[calc(100dvh-118px-24px)] max-md:w-full max-md:rounded-[18px]"
                    onClick={() => handleTap(reel, index)}
                  >
                    {reel.video ? (
                      <video
                        className="block h-full w-full object-cover"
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
                      <img
                        className="block h-full w-full object-cover"
                        src={reel.thumbnail || reel.imageUrl}
                        alt={reel.caption}
                      />
                    )}

                    {heartId === reel._id && (
                      <div className="pointer-events-none absolute inset-0 z-[4] flex animate-[heart-pop_0.8s_ease_forwards] items-center justify-center text-[76px] text-white [text-shadow:0_6px_30px_rgba(0,0,0,0.55)]">
                        ♥
                      </div>
                    )}
                    {index === activeIndex && paused && (
                      <div className="pointer-events-none absolute inset-0 flex items-center justify-center text-[76px] text-white/90 [text-shadow:0_6px_30px_rgba(0,0,0,0.55)]">
                        ▶
                      </div>
                    )}

                    <button
                      className="absolute right-3.5 top-3.5 z-[3] flex h-10 w-10 items-center justify-center rounded-full bg-black/45 text-[17px] text-white"
                      onClick={(event) => {
                        event.stopPropagation();
                        setMuted(!muted);
                      }}
                    >
                      {muted ? "🔇" : "🔊"}
                    </button>

                    <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[rgba(10,2,24,0.78)] to-transparent px-[18px] pb-5 pt-14 text-white max-md:pb-4 max-md:pl-3.5 max-md:pr-[74px] max-md:pt-12">
                      <div className="flex items-center gap-2.5">
                        <Link
                          to={"/profile/" + reel.user?.username}
                          onClick={(event) => event.stopPropagation()}
                        >
                          <img
                            className="h-[38px] w-[38px] rounded-full border-2 border-white object-cover"
                            src={reel.user?.profilePic || "/images/image_1.jpg"}
                            alt={reel.user?.username}
                          />
                        </Link>
                        <Link
                          className="text-[15px] font-extrabold text-white [text-shadow:none]"
                          to={"/profile/" + reel.user?.username}
                          onClick={(event) => event.stopPropagation()}
                        >
                          @{reel.user?.username}
                        </Link>
                        {!isMine && (
                          <button
                            className="rounded-full border-[1.5px] border-white bg-transparent px-3.5 py-[5px] text-[12.5px] font-extrabold text-white"
                            onClick={(event) => {
                              event.stopPropagation();
                              toggleFollow(reel);
                            }}
                          >
                            {following ? "Following" : "Follow"}
                          </button>
                        )}
                      </div>
                      <p className="mt-2.5 text-sm leading-normal">{reel.caption}</p>
                      <p className="mt-1.5 text-[12.5px] opacity-90">
                        ♪ Original audio{reel.location ? " · " + reel.location : ""} · 👁{" "}
                        {formatCount(reel.views)} views
                      </p>
                    </div>

                    {index === activeIndex && (
                      <div className="absolute inset-x-0 bottom-0 z-[3] h-[3.5px] bg-white/30">
                        <div
                          className="h-full bg-gradient-to-r from-brand to-coral transition-[width] duration-150"
                          style={{ width: progress + "%" }}
                        />
                      </div>
                    )}
                  </div>

                  {/* Like/Comment/Share/Save buttons: at the side on desktop, over the video on mobile */}
                  <div className="flex flex-col gap-3.5 pb-2 max-md:absolute max-md:bottom-[74px] max-md:right-2.5 max-md:gap-2 max-md:pb-0">
                    <button
                      className={`${reelActionBase} ${liked ? "text-coral max-md:text-[#ff8fa3]" : "max-md:text-white"}`}
                      onClick={() => toggleLike(reel)}
                    >
                      ♥<span className={reelActionCount}>{formatCount(reel.likes?.length || 0)}</span>
                    </button>
                    <button
                      className={`${reelActionBase} max-md:text-white`}
                      onClick={() =>
                        setCommentsFor(commentsFor === reel._id ? null : reel._id)
                      }
                    >
                      💬<span className={reelActionCount}>{formatCount(reel.comments?.length || 0)}</span>
                    </button>
                    <button className={`${reelActionBase} max-md:text-white`} onClick={() => shareReel(reel)}>
                      ↗<span className={reelActionCount}>{formatCount(reel.shares || 0)}</span>
                    </button>
                    <button
                      className={`${reelActionBase} ${saved ? "text-coral max-md:text-[#ff8fa3]" : "max-md:text-white"}`}
                      onClick={() => toggleSave(reel)}
                    >
                      🔖<span className={reelActionCount}>{saved ? "Saved" : "Save"}</span>
                    </button>
                  </div>
                </div>
              </section>
            );
          })}
          {reels.length === 0 && <p className="p-10 text-center max-md:p-7">Reels load ho rahi hain...</p>}
        </div>

        {loadingMore && (
          <div className="pointer-events-none absolute bottom-5 left-1/2 z-[7] flex -translate-x-1/2 items-center gap-2 rounded-full bg-black/65 px-4 py-2 text-xs font-bold text-white">
            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
            Loading more...
          </div>
        )}

        {/* Up/down arrow buttons only on large screens */}
        <div className="absolute right-[26px] top-1/2 z-[5] flex -translate-y-1/2 flex-col gap-2.5 max-md:hidden">
          <button
            className="h-11 w-11 rounded-full border border-line bg-white text-lg font-extrabold dark:border-night-line dark:bg-night-card dark:text-night-text disabled:cursor-not-allowed disabled:opacity-35"
            onClick={() => scrollToReel(activeIndex - 1)}
            disabled={activeIndex === 0}
          >
            ↑
          </button>
          <button
            className="h-11 w-11 rounded-full border border-line bg-white text-lg font-extrabold dark:border-night-line dark:bg-night-card dark:text-night-text disabled:cursor-not-allowed disabled:opacity-35"
            onClick={() => scrollToReel(activeIndex + 1)}
            disabled={activeIndex >= reels.length - 1}
          >
            ↓
          </button>
        </div>

        {/* Comments panel: on the right side on desktop, a bottom sheet on mobile */}
        {activeReel && commentsFor === activeReel._id && (
          <aside className="absolute bottom-[18px] right-[86px] top-[18px] z-[6] flex w-[330px] flex-col overflow-hidden rounded-3xl border border-line bg-white shadow-[0_18px_50px_rgba(60,10,90,0.16)] dark:border-[#2c2145] dark:bg-[#171221] max-md:bottom-2.5 max-md:left-2.5 max-md:right-2.5 max-md:top-auto max-md:h-[62%] max-md:w-auto max-md:rounded-[20px]">
            <div className="flex items-center justify-between border-b border-[#f0ebfa] px-[18px] py-4 dark:border-night-line">
              <b>Comments</b>
              <button className="bg-transparent text-[17px] font-extrabold text-muted" onClick={() => setCommentsFor(null)}>
                ✕
              </button>
            </div>
            <div className="flex flex-1 flex-col gap-3.5 overflow-y-auto px-[18px] py-3.5">
              {(activeReel.comments || []).map((comment) => (
                <div className="flex items-start gap-2.5" key={comment._id}>
                  <img
                    className="h-[34px] w-[34px] rounded-full object-cover"
                    src={comment.user?.profilePic || "/images/image_1.jpg"}
                    alt={comment.user?.username}
                  />
                  <p className="text-[13.5px] leading-normal">
                    <b>{comment.user?.username}</b> {comment.text}
                  </p>
                </div>
              ))}
              {(activeReel.comments || []).length === 0 && (
                <p className="text-sm text-muted dark:text-night-muted">Pehla comment tum karo.</p>
              )}
            </div>
            <form
              className="flex gap-2 border-t border-[#f0ebfa] p-3.5 dark:border-night-line"
              onSubmit={(event) => {
                event.preventDefault();
                addComment(activeReel);
              }}
            >
              <input
                className="min-w-0 flex-1 rounded-full border border-line bg-surface px-3.5 py-[11px] outline-none focus:border-brand dark:border-[#2c2145] dark:bg-[#211838] dark:text-[#f3f0ff]"
                value={commentText}
                onChange={(event) => setCommentText(event.target.value)}
                placeholder="Comment likho..."
              />
              <button
                type="submit"
                className="rounded-full bg-gradient-to-r from-brand to-coral px-[18px] font-extrabold text-white"
              >
                Post
              </button>
            </form>
          </aside>
        )}

        {toast && (
          <div className="fixed bottom-7 left-1/2 z-[200] -translate-x-1/2 animate-[toast-in_0.25s_ease] whitespace-nowrap rounded-full bg-ink px-[22px] py-[13px] text-sm font-bold text-white shadow-[0_16px_40px_rgba(20,5,40,0.35)] max-md:bottom-[calc(62px+16px)] max-md:max-w-[calc(100vw-32px)] max-md:whitespace-normal max-md:text-center dark:bg-night-card">
            {toast}
          </div>
        )}
      </main>
    </AppLayout>
  );
}

export default Reels;
