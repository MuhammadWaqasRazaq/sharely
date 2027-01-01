import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import api from "../services/api";
import { useRealtime } from "../context/RealtimeContext";
import { pageColumn } from "../ui";

// Notifications page: likes, comments, follows and follow requests.
// Follow requests are accepted or deleted from here.

const peopleCard =
  "mb-[22px] rounded-3xl border border-line bg-white p-5 shadow-card dark:border-night-line dark:bg-night-card max-[520px]:rounded-[18px] max-[520px]:p-3.5";
const peopleRow = "flex flex-wrap items-center gap-3 py-[11px] text-ink dark:text-night-text";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [followRequests, setFollowRequests] = useState([]);
  const { setUnreadNotifications } = useRealtime();

  // Fetches notifications when the page opens; shows samples if empty.
  useEffect(() => {
    async function loadNotifications() {
      try {
        const response = await api.get("/notifications");
        setNotifications(response.data.notifications || []);
        setFollowRequests(response.data.followRequests || []);
        await api.put("/notifications/read");
        // Clear the sidebar badge after the backend has marked everything read.
        setUnreadNotifications(0);
      } catch (error) {
        setNotifications([]);
        setFollowRequests([]);
      }
    }
    loadNotifications();
  }, []);

  // Accepting a follow request: that user becomes a follower.
  async function acceptRequest(person) {
    setFollowRequests(followRequests.filter((item) => item._id !== person._id));
    try {
      await api.post("/users/follow-requests/" + person._id + "/accept");
    } catch (error) {
      // With a sample request, it is only removed from the list.
    }
  }

  // Deletes a follow request.
  async function deleteRequest(person) {
    setFollowRequests(followRequests.filter((item) => item._id !== person._id));
    try {
      await api.delete("/users/follow-requests/" + person._id);
    } catch (error) {
      // With a sample request, it is only removed from the list.
    }
  }

  return (
    <AppLayout>
      <main className={`${pageColumn} max-w-[640px]`}>
        <h2 className="mb-2 text-[28px] font-bold max-md:text-[23px] max-[520px]:text-[21px]">Notifications</h2>

        {followRequests.length > 0 && (
          <div className={peopleCard}>
            <b>Follow requests</b>
            {followRequests.map((person) => (
              <div className={peopleRow} key={person._id}>
                <img src={person.profilePic || "/images/image_1.jpg"} alt={person.username} className="h-11 w-11 rounded-full object-cover" />
                <div>
                  <div className="text-[14.5px] font-extrabold">{person.username}</div>
                  <div className="text-[12.5px] text-[#9ca3af]">wants to follow you</div>
                </div>
                <div className="ml-auto flex gap-2">
                  <button
                    className="rounded-full bg-brand px-4 py-2 text-[13px] font-extrabold text-white"
                    onClick={() => acceptRequest(person)}
                  >
                    Accept
                  </button>
                  <button
                    className="rounded-full bg-lavender px-4 py-2 text-[13px] font-extrabold text-[#374151] dark:bg-night-lavender dark:text-night-text"
                    onClick={() => deleteRequest(person)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className={peopleCard}>
          <b>Today</b>
          {notifications.length === 0 && (
            <p className="py-3 text-sm text-muted dark:text-night-muted">
              No notifications yet.
            </p>
          )}
          {notifications.map((notification) => (
            <div className={peopleRow} key={notification._id}>
              <img
                src={notification.fromUser?.profilePic || "/images/image_1.jpg"}
                alt={notification.fromUser?.username}
                className="h-11 w-11 rounded-full object-cover"
              />
              <div>
                <Link
                  to={"/profile/" + notification.fromUser?.username}
                  className="text-[14.5px] font-extrabold text-ink dark:text-night-text"
                >
                  {notification.fromUser?.username}
                </Link>
                <span className="text-sm text-[#374151] dark:text-night-muted"> {notification.text}</span>
              </div>
              {notification.post?.imageUrl && (
                <img
                  className="ml-auto h-[46px] w-[46px] rounded-xl object-cover"
                  src={notification.post.imageUrl}
                  alt="Post"
                />
              )}
            </div>
          ))}
        </div>
      </main>
    </AppLayout>
  );
}

export default Notifications;
