import { useEffect, useState } from "react";
import api from "../services/api";
import { useAuth } from "../context/AuthContext";

// Post detail modal: large photo on the left, comments on the right.
// Used on Explore/Profile when a post is opened from a grid tile.
function PostDetailModal({ postId, fallbackPost, profileUser, onClose }) {
  const { user } = useAuth();
  const [post, setPost] = useState(null);
  const [comments, setComments] = useState([]);
  const [commentText, setCommentText] = useState("");
  const [loading, setLoading] = useState(true);

  // Fetch the fresh post (with populated user and comments). For sample/demo
  // posts, or if the request fails, use the post passed in from the grid.
  useEffect(() => {
    let cancelled = false;

    async function loadPost() {
      const isSample = String(postId).startsWith("sample");
      if (!isSample) {
        try {
          const response = await api.get("/posts/" + postId);
          if (!cancelled) {
            setPost(response.data.post);
            setComments(response.data.post.comments || []);
            setLoading(false);
            return;
          }
        } catch (error) {
          // Fall back to the post from the page below.
        }
      }
      if (!cancelled && fallbackPost) {
        const fallback = {
          ...fallbackPost,
          user:
            fallbackPost.user && fallbackPost.user.username
              ? fallbackPost.user
              : profileUser,
        };
        setPost(fallback);
        setComments(fallback.comments || []);
      }
      if (!cancelled) setLoading(false);
    }

    loadPost();
    return () => {
      cancelled = true;
    };
  }, [postId, fallbackPost, profileUser]);

  // Close the modal with the Escape key.
  useEffect(() => {
    function onKeyDown(event) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  // Add a comment: optimistic on screen, then save to the backend.
  async function handleComment(event) {
    event.preventDefault();
    if (!commentText.trim() || !post) return;
    const newComment = {
      _id: "temp-" + Date.now(),
      user: {
        username: user?.username || "you",
        profilePic: user?.profilePic || "/images/image_1.jpg",
      },
      text: commentText.trim(),
      likes: [],
    };
    setComments((old) => [...old, newComment]);
    setCommentText("");

    if (!String(post._id).startsWith("sample")) {
      try {
        const response = await api.post("/posts/" + post._id + "/comments", {
          text: newComment.text,
        });
        setComments(response.data.post.comments || []);
      } catch (error) {
        // Keep the optimistic comment on screen if the request fails.
      }
    }
  }

  // Like/unlike a comment.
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
    if (!String(post._id).startsWith("sample") && !String(comment._id).startsWith("temp")) {
      try {
        await api.post("/posts/" + post._id + "/comments/" + comment._id + "/like");
      } catch (error) {
        // Keep the UI state on failure.
      }
    }
  }

  return (
    <div
      className="fixed inset-0 z-[140] flex items-center justify-center bg-[rgba(12,6,28,0.72)] p-7 max-md:p-3"
      onClick={onClose}
    >
      <div
        className="grid w-[min(980px,96vw)] grid-cols-[1.15fr_1fr] overflow-hidden rounded-3xl bg-white dark:bg-night-card max-md:max-h-[92dvh] max-md:w-[96vw] max-md:grid-cols-1 max-md:overflow-y-auto max-md:rounded-[20px]"
        onClick={(event) => event.stopPropagation()}
      >
        {loading || !post ? (
          <div className="col-span-2 flex min-h-[320px] items-center justify-center p-8 text-sm text-muted dark:text-night-muted">
            Loading post...
          </div>
        ) : (
          <>
            <img
              className="h-full min-h-[520px] w-full object-cover max-md:aspect-[4/3] max-md:h-auto max-md:min-h-0"
              src={post.imageUrl}
              alt={post.caption}
            />
            <div className="overflow-y-auto p-[22px] max-md:overflow-visible max-md:p-4">
              <div className="flex items-center gap-3">
                <div className="h-[46px] w-[46px] rounded-full bg-gradient-to-br from-brand to-coral p-[2.5px]">
                  <img
                    src={post.user?.profilePic || "/images/image_1.jpg"}
                    alt={post.user?.username}
                    className="h-full w-full rounded-full border-2 border-white object-cover"
                  />
                </div>
                <div>
                  <div className="text-[15px] font-extrabold">{post.user?.username}</div>
                  <div className="text-[13px] text-muted dark:text-night-muted">{post.location}</div>
                </div>
                <button
                  className="ml-auto text-2xl font-extrabold text-muted dark:text-night-muted"
                  onClick={onClose}
                  aria-label="Close"
                >
                  ✕
                </button>
              </div>

              <p className="mt-3 text-[14.5px] leading-[1.55]">
                <b>{post.user?.username}</b> {post.caption}
              </p>
              <p className="mt-2 text-sm text-muted dark:text-night-muted">
                {post.likes?.length || 0} likes · {post.shares || 0} shares
              </p>

              <div className="mt-3.5 border-t border-[#f0ebfa] pt-3 dark:border-night-line">
                {comments.map((comment) => {
                  const commentLiked = comment.likes?.some(
                    (id) => String(id) === String(user?._id)
                  );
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
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default PostDetailModal;
