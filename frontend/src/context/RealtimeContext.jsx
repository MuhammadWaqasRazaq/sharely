import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { connectSocket, disconnectSocket } from "../services/socket";
import api from "../services/api";

// The realtime context gives the whole app live things:
// who is online, how many unread messages/notifications there are (sidebar badges),
// and the toast that appears at the bottom when someone likes/comments/follows.
// The socket connects only on login and closes on logout.
const RealtimeContext = createContext(null);

// This component is placed inside AuthProvider in App.
export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  // Shows a small toast that disappears by itself after 4 seconds.
  function showToast(text) {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }

  // At first, fetch the existing unread counts via REST; then the socket keeps them live.
  async function loadUnreadCounts() {
    try {
      const chats = await api.get("/messages/conversations");
      const total = chats.data.conversations.reduce((sum, chat) => sum + chat.unread, 0);
      setUnreadMessages(total);
    } catch (error) {
      // If the backend is down, the badge will just stay at zero; no problem.
    }
    try {
      const notes = await api.get("/notifications");
      setUnreadNotifications(notes.data.unread || 0);
    } catch (error) {
      // Same here, staying silent is fine.
    }
  }

  // On login/logout, connect or close the socket and listen for live events.
  useEffect(() => {
    if (!user) {
      disconnectSocket();
      setOnlineUsers([]);
      setUnreadMessages(0);
      setUnreadNotifications(0);
      return;
    }

    loadUnreadCounts();
    const socket = connectSocket();

    // As soon as the backend connects, it sends the online list.
    socket.on("onlineUsers", (ids) => setOnlineUsers(ids));
    socket.on("userOnline", (id) =>
      setOnlineUsers((old) => (old.includes(id) ? old : [...old, id]))
    );
    socket.on("userOffline", (id) =>
      setOnlineUsers((old) => old.filter((onlineId) => onlineId !== id))
    );

    // New message arrived: if not on the Messages page, increment the badge.
    // The Messages page itself also listens to this event to update the chat.
    socket.on("newMessage", () => {
      if (!window.location.pathname.startsWith("/messages")) {
        setUnreadMessages((count) => count + 1);
        showToast("Naya message aaya hai");
      }
    });

    // Live update for like/comment/follow: badge + toast.
    socket.on("newNotification", (notification) => {
      setUnreadNotifications((count) => count + 1);
      const name = notification.fromUser?.username || "Kisi";
      showToast(name + " " + (notification.text || "ne kuch kiya"));
    });

    // Cleanup: remove old listeners when the user changes or logs out.
    return () => {
      socket.off("onlineUsers");
      socket.off("userOnline");
      socket.off("userOffline");
      socket.off("newMessage");
      socket.off("newNotification");
    };
  }, [user]);

  return (
    <RealtimeContext.Provider
      value={{
        onlineUsers,
        unreadMessages,
        setUnreadMessages,
        unreadNotifications,
        setUnreadNotifications,
        showToast,
      }}
    >
      {children}
      {toast && <div className="live-toast">{toast}</div>}
    </RealtimeContext.Provider>
  );
}

// Easy way to get live things on any page: const { onlineUsers } = useRealtime();
export function useRealtime() {
  return useContext(RealtimeContext);
}
