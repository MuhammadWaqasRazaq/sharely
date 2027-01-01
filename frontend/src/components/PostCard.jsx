import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";
import Caption from "./Caption";

// PostCard aik post ka poora card hai: header, photo, like/comment/share/save, caption.
// Double-click like, post detail modal, share menu aur options menu bhi isi mein hain.
// Home aur Profile dono jagah yahi component use hota hai.

// Chhoti chhoti repeated styles, taake neeche JSX saaf aur parhne mein asaan rahe.
const actionButton =
  "flex items-center gap-[7px] text-sm font-bold text-ink dark:text-night-text max-[520px]:gap-1.5 max-[520px]:text-[13px]";
const actionIcon = "h-6 w-6 max-[520px]:h-[21px] max-[520px]:w-[21px]";
const menuItem =
  "rounded-[10px] px-3 py-2.5 text-left text-sm font-semibold text-ink hover:bg-surface dark:text-night-text dark:hover:bg-night-surface";

function PostCard({ post, onDelete }) {
  const { user } = useAuth();
  const { showToast } = useRealtime();
  const [liked, setLiked] = useState(post.likes?.some((id) => String(id) === String(user?._id)));
  const [likeCount, setLikeCount] = useState(post.likes?.length || 0);
  const [saved, setSaved] = useState(Boolean(post.saved));
  const [shareCount, setShareCount] = useState(post.shares || 0);
  const [comments, setComments] = useState(post.comments || []);
  const [commentCount, setCommentCount] = useState(
    post.commentsCount ?? post.comments?.length ?? 0
  );
  const [detailsLoaded, setDetailsLoaded] = useState(Boolean(post.comments?.length));
  const [commentsLoading, setCommentsLoading] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [showComments, setShowComments] = useState(false);
  const [showDetail, setShowDetail] = useState(false);
  const [showShareMenu, setShowShareMenu] = useState(false);
  const [showOptions, setShowOptions] = useState(false);
  const [heartBurst, setHeartBurst] = useState(false);
  const [shareSearch, setShareSearch] = useState("");
  const [shareResults, setShareResults] = useState([]);

  const isMyPost = String(post.user?._id) === String(user?._id);
  const isSample = String(post._id).startsWith("sample");

  // Like lagana/hatana. Double-click par sirf like lagta hai, hat-ta nahi.
  async function handleLike(onlyLike) {
    if (onlyLike && liked) return;
    const newLiked = onlyLike ? true : !liked;
    setLiked(newLiked);
    setLikeCount(newLiked ? likeCount + 1 : likeCount - 1);
    if (!isSample) {
      try {
        await api.post("/posts/" + post._id + "/like");
      } catch (error) {
        // Backend band ho to UI phir bhi chalta rahega.
      }
    }
  }

  // Photo par double-click: bara dil animation + like.
  function handleDoubleClick() {
    setHeartBurst(true);
    setTimeout(() => setHeartBurst(false), 800);
    handleLike(true);
  }

  // Save button: post saved list mein dalta ya nikalta hai.
  async function handleSave() {
    setSaved(!saved);
    if (!isSample) {
      try {
        await api.post("/posts/" + post._id + "/save");
      } catch (error) {
        // Sample data par sirf UI badalta hai.
      }
    }
  }

  // Share count backend mein barhata hai, dono share tareeqon par chalta hai.
  async function countShare() {
    setShareCount(shareCount + 1);
    if (!isSample) {
      try {
        await api.post("/posts/" + post._id + "/share");
      } catch (error) {
        // Khamoshi theek hai, share screen par ho chuka hai.
      }
    }
  }

  // Share menu se link copy karna.
  async function copyPostLink() {
    const link = window.location.origin + "/profile/" + post.user?.username;
    try {
      await navigator.clipboard.writeText(link);
      showToast("Post ka link copy ho gaya");
    } catch (error) {
      showToast(link);
    }
    countShare();
    setShowShareMenu(false);
  }

  // Share ke liye dost search karna.
  async function searchShareUsers(value) {
    setShareSearch(value);
    if (!value.trim()) {
      setShareResults([]);
      return;
    }
    try {
      const response = await api.get("/users/search?q=" + encodeURIComponent(value));
      setShareResults(response.data.users);
    } catch (error) {
      setShareResults([]);
    }
  }

  // Post dost ko message mein bhejna (photo ke saath).
  async function sendPostToUser(person) {
    try {
      await api.post("/messages/" + person._id, {
        text: post.user?.username + " ki post dekho: " + (post.caption || ""),
        image: post.imageUrl,
      });
      showToast("Post " + person.username + " ko bhej di");
    } catch (error) {
      showToast("Post bhej di (demo)");
    }
    countShare();
    setShowShareMenu(false);
  }

  // Options menu: report karna, admin dashboard mein jati hai.
  async function handleReport() {
    setShowOptions(false);
    if (!isSample) {
      try {
        await api.post("/reports", {
          reportedPost: post._id,
          reportedUser: post.user?._id,
          reason: "User ne post report ki",
        });
      } catch (error) {
        // Demo par bhi toast aa jata hai.
      }
    }
    showToast("Report bhej di, admin dekh lega");
  }

  // Options menu: post walay ko unfollow karna.
  async function handleUnfollow() {
    setShowOptions(false);
    if (!isSample) {
      try {
        await api.post("/users/" + post.user._id + "/unfollow");
      } catch (error) {
        // Khamoshi theek hai.
      }
    }
    showToast(post.user?.username + " ko unfollow kar diya");
  }

  // Options menu: apni post delete karna.
  async function handleDeletePost() {
    setShowOptions(false);
    if (!isSample) {
      try {
        await api.delete("/posts/" + post._id);
      } catch (error) {
        // Khamoshi theek hai.
      }
    }
    showToast("Post delete ho gayi");
    if (onDelete) onDelete(post._id);
  }

  // Detail modal kholta hai aur feed summary se poore comments alag se mangwata hai.
  async function openDetail() {
    setShowDetail(true);
    if (detailsLoaded || isSample) return;

    setDetailsLoaded(true);
    setCommentsLoading(true);
    try {
      const response = await api.get("/posts/" + post._id);
      const fullPost = response.data.post;
      setComments(fullPost.comments || []);
      setCommentCount(fullPost.comments?.length ?? fullPost.commentsCount ?? 0);
    } catch (error) {
      setDetailsLoaded(false);
    } finally {
      setCommentsLoading(false);
    }
  }

  // Comment bhejna: likha hua comment list mein foran dikhta hai,
  // backend par bhi save ho jata hai agar asli post hai.
  async function handleComment(event) {
    event.preventDefault();
    if (!commentText.trim()) return;
    const newComment = {
      _id: "temp-" + Date.now(),
      user: { username: user?.username || "you", profilePic: user?.profilePic || "/images/image_1.jpg" },
      text: commentText,
      likes: [],
    };
    setComments([...comments, newComment]);
    setCommentCount((count) => count + 1);
    setCommentText("");
    if (!isSample) {
      try {
        const response = await api.post("/posts/" + post._id + "/comments", { text: newComment.text });
        setComments(response.data.post.comments || []);
        setCommentCount(response.data.post.comments?.length ?? commentCount + 1);
      } catch (error) {
        // Sample data par comment sirf screen par rehta hai.
      }
    }
  }

  // Comment par like lagana ya hatana.
  async function handleCommentLike(comment) {
    const alreadyLiked = comment.likes?.some((id) => String(id) === String(user?._id));
    setComments((old) =>
      old.map((item) =>
        item._id === comment._id
          ? {
              ...item,
              likes: alreadyLiked
                ? item.likes.filter((id) => String(id) !== String(user?._id))
                : [...(item.likes || []), user?._id],
            }
          : item
      )
    );
    if (!isSample && !String(comment._id).startsWith("temp")) {
      try {
        await api.post("/posts/" + post._id + "/comments/" + comment._id + "/like");
      } catch (error) {
        // Khamoshi theek hai.
      }
    }
  }

  // Comments ki list, card mein bhi aur detail modal mein bhi yahi use hoti hai.
  function commentsList() {
    return (
      <div className="mt-3.5 border-t border-[#f0ebfa] pt-3 dark:border-night-line">
        {comments.map((comment) => {
          const commentLiked = comment.likes?.some((id) => String(id) === String(user?._id));
          return (
            <div key={comment._id} className="mb-3 flex items-start gap-2.5">
              <img
                src={comment.user?.profilePic || "/images/image_1.jpg"}
                alt={comment.user?.username}
                className="h-8 w-8 flex-none rounded-full object-cover"
              />
              <p className="mt-1 flex-1 text-sm">
                <b>{comment.user?.username}</b> {comment.text}
              </p>
              <button
                className={`text-[12.5px] font-bold ${commentLiked ? "text-coral" : "text-[#9ca3af]"}`}
                onClick={() => handleCommentLike(comment)}
              >
                ♥ {comment.likes?.length || 0}
              </button>
            </div>
          );
        })}
        <form className="mt-2.5 flex gap-2.5" onSubmit={handleComment}>
          <input
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            placeholder="Add a comment..."
            className="h-[42px] min-w-0 flex-1 rounded-full border border-line bg-surface px-[15px] outline-none focus:border-brand dark:border-night-line dark:bg-night-surface dark:text-night-text"
          />
          <button type="submit" className="font-extrabold text-brand">
            Post
          </button>
        </form>
      </div>
    );
  }

  const avatar = (
    <div className="h-[46px] w-[46px] rounded-full bg-gradient-to-br from-brand to-coral p-[2.5px] max-md:h-10 max-md:w-10">
      <img
        src={post.user?.profilePic || "/images/image_1.jpg"}
        alt={post.user?.username}
        className="h-full w-full rounded-full border-2 border-white object-cover"
      />
    </div>
  );

  return (
    <article className="mt-6 rounded-3xl border border-line bg-white p-5 shadow-card dark:border-night-line dark:bg-night-card max-md:mt-4 max-md:rounded-[18px] max-md:p-3.5 max-[520px]:rounded-2xl max-[520px]:p-3">
      <div className="flex items-center gap-3">
        {avatar}
        <div>
          <div className="text-[15px] font-extrabold">
            <Link to={"/profile/" + post.user?.username} className="text-ink dark:text-night-text">
              {post.user?.username}
            </Link>
          </div>
          <div className="text-[13px] text-muted dark:text-night-muted">{post.location}</div>
        </div>
        <div className="relative ml-auto">
          <button
            className="px-2 py-1 text-[17px] text-muted dark:text-night-muted"
            onClick={() => setShowOptions(!showOptions)}
            aria-label="Post options"
          >
            ⋯
          </button>
          {showOptions && (
            <div className="absolute right-0 top-[calc(100%+8px)] z-[60] flex min-w-[210px] max-w-[calc(100vw-32px)] flex-col rounded-2xl border border-line bg-white p-2 shadow-[0_18px_44px_rgba(60,10,90,0.16)] dark:border-night-line dark:bg-night-card max-md:min-w-[190px]">
              {isMyPost ? (
                <button className={`${menuItem} text-[#c81e3a]`} onClick={handleDeletePost}>
                  Delete post
                </button>
              ) : (
                <>
                  <button className={`${menuItem} text-[#c81e3a]`} onClick={handleReport}>
                    Report
                  </button>
                  <button className={menuItem} onClick={handleUnfollow}>
                    Unfollow
                  </button>
                </>
              )}
              <button className={menuItem} onClick={() => setShowOptions(false)}>
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="relative" onDoubleClick={handleDoubleClick}>
        <img
          className="mt-4 block aspect-[4/3] w-full rounded-2xl object-cover max-md:mt-3 max-md:rounded-xl"
          src={post.imageUrl}
          alt={post.caption}
        />
        {heartBurst && (
          <div className="pointer-events-none absolute inset-0 flex animate-[heart-pop_0.8s_ease_forwards] items-center justify-center text-[110px] text-white [text-shadow:0_10px_40px_rgba(0,0,0,0.4)]">
            ❤️
          </div>
        )}
      </div>

      <div className="mt-4 flex flex-wrap items-center gap-[18px] max-md:mt-3 max-md:gap-3.5 max-[520px]:gap-2.5">
        <button className={`${actionButton} ${liked ? "text-coral" : ""}`} onClick={() => handleLike(false)}>
          <svg viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" className={actionIcon}>
            <path d="M12 20.5C7 16.5 3.5 13.3 3.5 9.6A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.6c0 3.7-3.5 6.9-8.5 10.9Z" />
          </svg>
          {likeCount}
        </button>
        <button className={actionButton} onClick={openDetail}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={actionIcon}>
            <path d="M4 5h16v11H9l-5 4z" />
          </svg>
          {commentCount}
        </button>
        <div className="relative">
          <button className={actionButton} onClick={() => setShowShareMenu(!showShareMenu)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className={actionIcon}>
              <path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" />
            </svg>
            {shareCount > 0 && shareCount}
          </button>
          {showShareMenu && (
            <div className="absolute right-0 top-[calc(100%+8px)] z-[60] flex min-w-[210px] max-w-[calc(100vw-32px)] flex-col rounded-2xl border border-line bg-white p-2 shadow-[0_18px_44px_rgba(60,10,90,0.16)] dark:border-night-line dark:bg-night-card max-md:min-w-[190px]">
              <button className={menuItem} onClick={copyPostLink}>
                Copy link
              </button>
              <input
                value={shareSearch}
                onChange={(event) => searchShareUsers(event.target.value)}
                placeholder="Dost ko bhejo, naam likho"
                className="mx-0.5 my-1 h-10 rounded-full border border-line bg-surface px-3.5 text-sm outline-none dark:border-night-line dark:bg-night-surface dark:text-night-text"
              />
              {shareResults.map((person) => (
                <button key={person._id} className={menuItem} onClick={() => sendPostToUser(person)}>
                  {person.username} ko bhejo
                </button>
              ))}
            </div>
          )}
        </div>
        <button className={`${actionButton} ml-auto`} onClick={handleSave} aria-label="Save post">
          <svg viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8" className={actionIcon}>
            <path d="M6 3h12v18l-6-4-6 4z" />
          </svg>
        </button>
      </div>

      <Caption
        username={post.user?.username}
        caption={post.caption}
        className="mt-3 text-[14.5px] leading-[1.55] max-md:text-sm"
      />

      {commentCount > 0 && !showComments && (
        <p className="mt-2 cursor-pointer text-sm text-[#9ca3af]" onClick={openDetail}>
          View all {commentCount} comments
        </p>
      )}

      {showComments && commentsList()}

      {/* Post detail modal: bar i photo left, comments right (mobile par upar-neeche) */}
      {showDetail && (
        <div
          className="fixed inset-0 z-[140] flex items-center justify-center bg-[rgba(12,6,28,0.72)] p-7 max-md:p-3"
          onClick={() => setShowDetail(false)}
        >
          <div
            className="grid w-[min(980px,96vw)] grid-cols-[1.15fr_1fr] overflow-hidden rounded-3xl bg-white dark:bg-night-card max-md:max-h-[92dvh] max-md:w-[96vw] max-md:grid-cols-1 max-md:overflow-y-auto max-md:rounded-[20px]"
            onClick={(event) => event.stopPropagation()}
          >
            <img
              className="h-full min-h-[520px] w-full object-cover max-md:aspect-[4/3] max-md:h-auto max-md:min-h-0"
              src={post.imageUrl}
              alt={post.caption}
            />
            <div className="overflow-y-auto p-[22px] max-md:overflow-visible max-md:p-4">
              <div className="flex items-center gap-3">
                {avatar}
                <div>
                  <div className="text-[15px] font-extrabold">{post.user?.username}</div>
                  <div className="text-[13px] text-muted dark:text-night-muted">{post.location}</div>
                </div>
                <button
                  className="ml-auto text-2xl font-extrabold text-muted dark:text-night-muted"
                  onClick={() => setShowDetail(false)}
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>
              <p className="mt-3 text-[14.5px] leading-[1.55]">
                <b>{post.user?.username}</b> {post.caption}
              </p>
              <p className="mt-2 text-sm text-muted dark:text-night-muted">
                {likeCount} likes · {shareCount} shares
              </p>
              {commentsLoading ? (
                <p className="mt-3.5 border-t border-[#f0ebfa] pt-4 text-sm text-muted dark:border-night-line dark:text-night-muted">
                  Loading comments...
                </p>
              ) : (
                commentsList()
              )}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default PostCard;
