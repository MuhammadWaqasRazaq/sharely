import { useEffect, useState } from "react";
import AppLayout from "../components/AppLayout";
import RightPanel from "../components/RightPanel";
import PostCard from "../components/PostCard";
import api from "../services/api";
import { samplePosts } from "../data/sampleData";
import StoriesBar from "../components/StoriesBar";

// Home page: left sidebar, beech mein stories aur feed, right par suggested users.
// Feed backend se aati hai; backend khaali ho to sample posts dikhte hain.
function Home() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);

  // Page khulne par feed mangta hai.
  useEffect(() => {
    async function loadFeed() {
      try {
        const response = await api.get("/posts/feed");
        if (response.data.posts.length > 0) {
          setPosts(response.data.posts);
        } else {
          setPosts(samplePosts.filter((post) => post.type === "post"));
        }
      } catch (error) {
        setPosts(samplePosts.filter((post) => post.type === "post"));
      } finally {
        setLoading(false);
      }
    }
    loadFeed();
  }, []);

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
      </main>

      <RightPanel />
    </AppLayout>
  );
}

export default Home;
