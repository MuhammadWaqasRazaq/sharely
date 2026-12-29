import { useState } from "react";
import { Link } from "react-router-dom";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";

// PostCard aik post ka poora card hai: header, photo, like/comment/share/save, caption.
// Ab is mein double-click like (bara dil animation), post detail modal,
// share menu (link copy / dost ko bhejna) aur options menu
// (report / unfollow / apni post delete) bhi hai.
// Home, Profile aur Explore teeno jagah yahi component use hota hai.
function PostCard({ post, onDelete }) {
  const { user } = useAuth();
  const { showToast } = useRealtime();
  const [liked, setLiked] = useState(post.likes?.some((id) => String(id) === String(user?._id)));
  const [likeCount, setLikeCount] = useState(post.likes?.length || 0);
  const [saved, setSaved] = useState(false);
  const [shareCount, setShareCount] = useState(post.shares || 0);
  const [comments, setComments] = useState(post.comments || []);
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
    setCommentText("");
    if (!isSample) {
      try {
        const response = await api.post("/posts/" + post._id + "/comments", { text: newComment.text });
        setComments(response.data.post.comments);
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
      <div className="comments-box">
        {comments.map((comment) => {
          const commentLiked = comment.likes?.some((id) => String(id) === String(user?._id));
          return (
            <div key={comment._id} className="comment-row">
              <img src={comment.user?.profilePic || "/images/image_1.jpg"} alt={comment.user?.username} />
              <p className="comment-line">
                <b>{comment.user?.username}</b> {comment.text}
              </p>
              <button
                className={commentLiked ? "comment-like liked" : "comment-like"}
                onClick={() => handleCommentLike(comment)}
              >
                ♥ {comment.likes?.length || 0}
              </button>
            </div>
          );
        })}
        <form className="comment-form" onSubmit={handleComment}>
          <input
            value={commentText}
            onChange={(event) => setCommentText(event.target.value)}
            placeholder="Add a comment..."
          />
          <button type="submit">Post</button>
        </form>
      </div>
    );
  }

  return (
    <article className="card post-card">
      <div className="post-header">
        <div className="avatar-ring">
          <img src={post.user?.profilePic || "/images/image_1.jpg"} alt={post.user?.username} />
        </div>
        <div>
          <div className="username">
            <Link to={"/profile/" + post.user?.username} className="username-link">
              {post.user?.username}
            </Link>
          </div>
          <div className="location">{post.location}</div>
        </div>
        <div className="post-menu-wrap">
          <button className="post-menu" onClick={() => setShowOptions(!showOptions)}>···</button>
          {showOptions && (
            <div className="dropdown-menu">
              {isMyPost ? (
                <button className="danger" onClick={handleDeletePost}>Delete post</button>
              ) : (
                <>
                  <button className="danger" onClick={handleReport}>Report</button>
                  <button onClick={handleUnfollow}>Unfollow</button>
                </>
              )}
              <button onClick={() => setShowOptions(false)}>Cancel</button>
            </div>
          )}
        </div>
      </div>

      <div className="post-photo-wrap" onDoubleClick={handleDoubleClick}>
        <img className="post-photo" src={post.imageUrl} alt={post.caption} />
        {heartBurst && <div className="heart-burst">♥</div>}
      </div>

      <div className="post-actions">
        <button className={liked ? "action-button liked" : "action-button"} onClick={() => handleLike(false)}>
          <svg viewBox="0 0 24 24" fill={liked ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8">
            <path d="M12 20.5C7 16.5 3.5 13.3 3.5 9.6A4.6 4.6 0 0 1 12 6a4.6 4.6 0 0 1 8.5 3.6c0 3.7-3.5 6.9-8.5 10.9Z" />
          </svg>
          {likeCount}
        </button>
        <button className="action-button" onClick={() => setShowDetail(true)}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M4 5h16v11H9l-5 4z" /></svg>
          {comments.length}
        </button>
        <div className="post-menu-wrap">
          <button className="action-button" onClick={() => setShowShareMenu(!showShareMenu)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" /></svg>
            {shareCount > 0 && shareCount}
          </button>
          {showShareMenu && (
            <div className="dropdown-menu share-menu">
              <button onClick={copyPostLink}>Copy link</button>
              <input
                value={shareSearch}
                onChange={(event) => searchShareUsers(event.target.value)}
                placeholder="Dost ko bhejo, naam likho"
              />
              {shareResults.map((person) => (
                <button key={person._id} onClick={() => sendPostToUser(person)}>
                  {person.username} ko bhejo
                </button>
              ))}
            </div>
          )}
        </div>
        <button className="action-button save" onClick={handleSave}>
          <svg viewBox="0 0 24 24" fill={saved ? "currentColor" : "none"} stroke="currentColor" strokeWidth="1.8"><path d="M6 3h12v18l-6-4-6 4z" /></svg>
        </button>
      </div>

      <p className="post-caption">
        <b>{post.user?.username}</b> {post.caption}
      </p>

      {comments.length > 0 && !showComments && (
        <p className="view-comments" onClick={() => setShowDetail(true)}>
          View all {comments.length} comments
        </p>
      )}

      {showComments && commentsList()}

      {/* Post detail modal: bari photo left, comments right */}
      {showDetail && (
        <div className="modal-backdrop" onClick={() => setShowDetail(false)}>
          <div className="post-detail-modal" onClick={(event) => event.stopPropagation()}>
            <img className="post-detail-photo" src={post.imageUrl} alt={post.caption} />
            <div className="post-detail-side">
              <div className="post-header">
                <div className="avatar-ring">
                  <img src={post.user?.profilePic || "/images/image_1.jpg"} alt={post.user?.username} />
                </div>
                <div>
                  <div className="username">{post.user?.username}</div>
                  <div className="location">{post.location}</div>
                </div>
                <button className="modal-close" onClick={() => setShowDetail(false)}>×</button>
              </div>
              <p className="post-caption">
                <b>{post.user?.username}</b> {post.caption}
              </p>
              <p className="muted-text">
                {likeCount} likes · {shareCount} shares
              </p>
              {commentsList()}
            </div>
          </div>
        </div>
      )}
    </article>
  );
}

export default PostCard;
