import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { sampleUsers } from "../data/sampleData";

// Notifications page: likes, comments, follows aur follow requests.
// Follow request yahin se accept ya delete hoti hai.
const sampleNotifications = [
  { _id: "n1", type: "follow", text: "ne tumhein follow kiya", fromUser: sampleUsers[1] },
  { _id: "n2", type: "like", text: "ne tumhari post like ki", fromUser: sampleUsers[2] },
  { _id: "n3", type: "comment", text: "ne tumhari post par comment kiya", fromUser: sampleUsers[3] },
];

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
    <div className="app-layout">
      <Sidebar />
      <main className="page-column narrow">
        <h2 className="page-title">Notifications</h2>

        {followRequests.length > 0 && (
          <div className="card people-card">
            <b>Follow requests</b>
            {followRequests.map((person) => (
              <div className="people-row" key={person._id}>
                <img src={person.profilePic || "/images/image_1.jpg"} alt={person.username} />
                <div>
                  <div className="people-username">{person.username}</div>
                  <div className="people-subtitle">wants to follow you</div>
                </div>
                <div className="request-actions">
                  <button className="follow-button" onClick={() => acceptRequest(person)}>Accept</button>
                  <button className="follow-button following" onClick={() => deleteRequest(person)}>Delete</button>
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="card people-card">
          <b>Today</b>
          {notifications.map((notification) => (
            <div className="people-row" key={notification._id}>
              <img
                src={notification.fromUser?.profilePic || "/images/image_1.jpg"}
                alt={notification.fromUser?.username}
              />
              <div>
                <Link to={"/profile/" + notification.fromUser?.username} className="people-username">
                  {notification.fromUser?.username}
                </Link>
                <span className="notification-text"> {notification.text}</span>
              </div>
              {notification.post?.imageUrl && (
                <img className="notification-thumb" src={notification.post.imageUrl} alt="Post" />
              )}
            </div>
          ))}
        </div>
      </main>
    </div>
  );
}

export default Notifications;
