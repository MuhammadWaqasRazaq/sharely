import { useEffect, useState } from "react";
import Sidebar from "../components/Sidebar";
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
    <div className="app-layout">
      <Sidebar />

      <main className="feed-column">
        <StoriesBar />

        {loading && <p className="loading-text">Feed load ho rahi hai...</p>}
        {posts.map((post) => (
          <PostCard key={post._id} post={post} />
        ))}
      </main>

      <RightPanel />
    </div>
  );
}

export default Home;
