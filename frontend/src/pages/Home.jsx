import { useEffect, useRef, useState } from "react";
import AppLayout from "../components/AppLayout";
import RightPanel from "../components/RightPanel";
import PostCard from "../components/PostCard";
import api from "../services/api";
import { samplePosts } from "../data/sampleData";
import StoriesBar from "../components/StoriesBar";

const PAGE_SIZE = 10;

// Home page: left sidebar, stories and feed in the middle, suggested users on the right.
// The feed loads page by page from the backend; if the backend is empty, sample posts are shown.
function Home() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [nextCursor, setNextCursor] = useState(null);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [loadMoreError, setLoadMoreError] = useState(false);
  const loadMoreRef = useRef(null);

  // Fetches the first page of the feed when the page opens.
  useEffect(() => {
    async function loadFeed() {
      try {
        const response = await api.get("/posts/feed", { params: { limit: PAGE_SIZE } });
        const data = response.data;
        if (data.posts?.length > 0) {
          setPosts(data.posts);
          setNextCursor(data.nextCursor || null);
          setHasMore(Boolean(data.hasMore));
        } else {
          setPosts(samplePosts.filter((post) => post.type === "post"));
          setHasMore(false);
        }
      } catch (error) {
        setPosts(samplePosts.filter((post) => post.type === "post"));
        setHasMore(false);
      } finally {
        setLoading(false);
      }
    }
    loadFeed();
  }, []);

  // Loads the next page (posts after the cursor).
  async function loadMore() {
    if (loadingMore || !hasMore || !nextCursor) return;
    setLoadingMore(true);
    setLoadMoreError(false);
    try {
      const response = await api.get("/posts/feed", {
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

  // The next page loads automatically as soon as the sentinel at the bottom of the page is visible.
  useEffect(() => {
    const target = loadMoreRef.current;
    if (!target || !hasMore || loadingMore || loadMoreError) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) loadMore();
      },
      { rootMargin: "300px" }
    );
    observer.observe(target);
    return () => observer.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMore, nextCursor, loadingMore, loadMoreError]);

  return (
    <AppLayout>
      <main className="mx-auto w-full max-w-[640px] flex-1 p-8 max-lg:p-6 max-md:p-4 max-[520px]:p-3">
        <StoriesBar />

        {loading && (
          <div className="flex items-center justify-center p-10 max-md:p-7" role="status" aria-label="Loading feed">
            <span className="h-9 w-9 animate-spin rounded-full border-[3px] border-line border-t-brand dark:border-night-line dark:border-t-coral" />
          </div>
        )}
        {posts.map((post) => (
          <PostCard key={post._id} post={post} />
        ))}

        {hasMore && (
          <div ref={loadMoreRef} className="flex justify-center py-6">
            <button
              type="button"
              onClick={loadMore}
              disabled={loadingMore}
              className="flex items-center gap-2 rounded-full border border-line bg-white px-5 py-2.5 text-[13.5px] font-bold text-ink transition hover:bg-surface disabled:cursor-not-allowed disabled:opacity-60 dark:border-night-line dark:bg-night-card dark:text-night-text dark:hover:bg-night-surface"
            >
              {loadingMore && (
                <span className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-brand" />
              )}
              {loadingMore ? "Loading..." : loadMoreError ? "Try again" : "Load more posts"}
            </button>
          </div>
        )}
      </main>

      <RightPanel />
    </AppLayout>
  );
}

export default Home;
