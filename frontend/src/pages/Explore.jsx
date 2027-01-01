import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import api from "../services/api";
import { samplePosts, sampleUsers } from "../data/sampleData";
import { btnChip, chipActive, pageColumn, searchClass } from "../ui";

// Category chips filter posts by keywords in their caption/location.
const CATEGORIES = [
  { label: "For You", pattern: null },
  { label: "Photography", pattern: /photo|camera|shoot|light|golden hour|street|portrait|sunset|sunlit|view|sky|rain/i },
  { label: "Architecture", pattern: /architecture|building|city|street|corner|cobblestone|lantern|museum|bridge|tower|house/i },
  { label: "Travel", pattern: /travel|trip|kyoto|hunza|lahore|karachi|coast|cliff|beach|ocean|wave|mountain|city/i },
  { label: "Design", pattern: /design|sketch|art|draw|studio|creative|interior/i },
  { label: "Food & Coffee", pattern: /food|coffee|chai|espresso|cafe|breakfast|brunch|lunch|dinner|bakery|friends/i },
];

const PAGE_SIZE = 18;

// Explore page: search on top, photo grid below.
// Typing a name in the search also finds users.
function Explore() {
  const [posts, setPosts] = useState([]);
  const [search, setSearch] = useState("");
  const [foundUsers, setFoundUsers] = useState([]);
  const [activeCategory, setActiveCategory] = useState("For You");
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);

  // Fetches the first page of explore posts when the page opens; shows samples if empty.
  useEffect(() => {
    async function loadExplore() {
      try {
        const response = await api.get("/posts/explore", { params: { limit: PAGE_SIZE } });
        const data = response.data;
        if (data.posts?.length > 0) {
          setPosts(data.posts);
          setNextCursor(data.nextCursor || null);
          setHasMore(Boolean(data.hasMore));
        } else {
          setPosts(samplePosts);
          setHasMore(false);
        }
      } catch (error) {
        setPosts(samplePosts);
        setHasMore(false);
      }
    }
    loadExplore();
  }, []);

  // Loads the next page and adds it to the grid.
  async function loadMorePosts() {
    if (loadingMore || !hasMore || !nextCursor) return;
    setLoadingMore(true);
    setLoadMoreError(false);
    try {
      const response = await api.get("/posts/explore", {
        params: { limit: PAGE_SIZE, cursor: nextCursor },
      });
      const data = response.data;
      setPosts((old) => {
        const seen = new Set(old.map((post) => String(post._id)));
        return [...old, ...(data.posts || []).filter((post) => !seen.has(String(post._id)))];
      });
      setNextCursor(data.nextCursor || null);
      setHasMore(Boolean(data.hasMore));
    } catch (error) {
      setLoadMoreError(true);
    } finally {
      setLoadingMore(false);
    }
  }

  // Searches for users via the backend as text is typed in the search box.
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
        sampleUsers.filter((person) => person.username.toLowerCase().includes(value.toLowerCase()))
      );
    }
  }

  const activePattern = CATEGORIES.find((category) => category.label === activeCategory)?.pattern;
  const visiblePosts = activePattern
    ? posts.filter((post) => activePattern.test(`${post.caption || ""} ${post.location || ""}`))
    : posts;

  const overlays =
    "pointer-events-none absolute inset-x-0 bottom-0 z-[1] bg-gradient-to-t from-[rgba(20,5,40,0.65)] to-transparent px-3.5 pb-3 pt-[26px] text-[13px] font-extrabold text-white opacity-0 transition-opacity group-hover:opacity-100 max-md:px-2 max-md:pb-2 max-md:pt-5 max-md:text-[11px] max-md:opacity-100";

  return (
    <AppLayout>
      <main className={pageColumn}>
        <input
          className={searchClass}
          value={search}
          onChange={handleSearch}
          placeholder="Search creators, photography, reels, or tags..."
        />

        <div className="my-[18px] flex flex-wrap gap-2.5 max-md:my-3.5 max-md:gap-2">
          {CATEGORIES.map((category) => (
            <button
              key={category.label}
              type="button"
              className={`${btnChip} cursor-pointer ${
                activeCategory === category.label ? chipActive : ""
              }`}
              onClick={() => setActiveCategory(category.label)}
            >
              {category.label}
            </button>
          ))}
        </div>

        {foundUsers.length > 0 && (
          <div className="mb-[22px] rounded-3xl border border-line bg-white p-5 shadow-card dark:border-night-line dark:bg-night-card max-[520px]:rounded-[18px] max-[520px]:p-3.5">
            <b>People</b>
            {foundUsers.map((person) => (
              <Link
                key={person._id}
                to={"/profile/" + person.username}
                className="flex items-center gap-3 py-[11px] text-ink dark:text-night-text"
              >
                <img src={person.profilePic || "/images/image_1.jpg"} alt={person.username} className="h-11 w-11 rounded-full object-cover" />
                <div>
                  <div className="text-[14.5px] font-extrabold">{person.username}</div>
                  <div className="text-[12.5px] text-[#9ca3af]">{person.fullName}</div>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="grid grid-cols-3 gap-3.5 max-md:gap-2.5 max-[520px]:gap-1.5">
          {visiblePosts.map((post) =>
            post.type === "reel" && post.video ? (
              <Link
                className="group relative block overflow-hidden rounded-[18px] max-md:rounded-[14px] max-[520px]:rounded-[10px]"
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
                  className="block aspect-square w-full object-cover"
                />
                <span className="absolute left-3 top-2.5 z-[2] text-[12.5px] font-extrabold text-white [text-shadow:0_2px_10px_rgba(0,0,0,0.65)]">
                  🎬 Reel
                </span>
                <div className={overlays}>
                  ♥ {post.likes?.length || 0} &nbsp; 👁 {post.views || 0} views
                </div>
              </Link>
            ) : (
              <Link
                className="group relative block overflow-hidden rounded-[18px] max-md:rounded-[14px] max-[520px]:rounded-[10px]"
                key={post._id}
                to={"/profile/" + post.user?.username + "?post=" + post._id}
              >
                <img src={post.imageUrl} alt={post.caption} className="block aspect-square w-full object-cover" />
                <div className={overlays}>
                  ♥ {post.likes?.length || 0} &nbsp; Comment {post.commentsCount ?? post.comments?.length ?? 0}
                </div>
              </Link>
            )
          )}
        </div>
        {visiblePosts.length === 0 && (
          <p className="py-8 text-center text-sm text-muted dark:text-night-muted">
            No posts in this category yet.
          </p>
        )}
        {hasMore && (
          <div className="flex justify-center py-6">
            <button
              type="button"
              onClick={loadMorePosts}
              disabled={loadingMore}
              className="flex items-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 text-[13.5px] font-bold text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60 dark:border-night-line dark:bg-night-card dark:text-night-text dark:hover:bg-night-surface"
            >
              {loadingMore && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-brand" />
              )}
              {loadingMore ? "Loading..." : loadMoreError ? "Try again" : "Load more"}
            </button>
          </div>
        )}
      </main>
    </AppLayout>
  );
}

export default Explore;
