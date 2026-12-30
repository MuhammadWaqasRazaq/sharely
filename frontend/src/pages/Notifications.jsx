import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import api from "../services/api";
import { sampleUsers } from "../data/sampleData";
import { pageColumn } from "../ui";

// Notifications page: likes, comments, follows aur follow requests.
// Follow request yahin se accept ya delete hoti hai.
const sampleNotifications = [
  { _id: "n1", type: "follow", text: "ne tumhein follow kiya", fromUser: sampleUsers[1] },
  { _id: "n2", type: "like", text: "ne tumhari post like ki", fromUser: sampleUsers[2] },
  { _id: "n3", type: "comment", text: "ne tumhari post par comment kiya", fromUser: sampleUsers[3] },
];

const peopleCard =
  "mb-[22px] rounded-3xl border border-line bg-white p-5 shadow-card dark:border-night-line dark:bg-night-card max-[520px]:rounded-[18px] max-[520px]:p-3.5";
const peopleRow = "flex flex-wrap items-center gap-3 py-[11px] text-ink dark:text-night-text";

function Notifications() {
  const [notifications, setNotifications] = useState([]);
  const [followRequests, setFollowRequests] = useState([]);

  // Page khulne par notifications mangta hai, khaali hon to sample dikhata hai.
  useEffect(() => {
    async function loadNotifications() {
      try {
        const response = await api.get("/notifications");
        setNotifications(
          response.data.notifications.length > 0 ? response.data.notifications : sampleNotifications
        );
        setFollowRequests(response.data.followRequests || []);
        await api.put("/notifications/read");
      } catch (error) {
        setNotifications(sampleNotifications);
      }
    }
    loadNotifications();
  }, []);

  // Follow request accept karna: woh user follower ban jata hai.
  async function acceptRequest(person) {
    setFollowRequests(followRequests.filter((item) => item._id !== person._id));
    try {
      await api.post("/users/follow-requests/" + person._id + "/accept");
    } catch (error) {
      // Sample request par sirf list se hat jati hai.
    }
  }

  // Follow request delete karna.
  async function deleteRequest(person) {
    setFollowRequests(followRequests.filter((item) => item._id !== person._id));
    try {
      await api.delete("/users/follow-requests/" + person._id);
    } catch (error) {
      // Sample request par sirf list se hat jati hai.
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
