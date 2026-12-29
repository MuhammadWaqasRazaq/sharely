import { createContext, useContext, useEffect, useRef, useState } from "react";
import { useAuth } from "./AuthContext";
import { connectSocket, disconnectSocket } from "../services/socket";
import api from "../services/api";

// Realtime context poori app ko live cheezain deta hai:
// kaun online hai, kitne unread messages/notifications hain (sidebar badges),
// aur neechay aanay wala toast jab koi like/comment/follow kare.
// Socket sirf login honay par judta hai, logout par band ho jata hai.
const RealtimeContext = createContext(null);

// Yeh component App mein AuthProvider ke andar lagta hai.
export function RealtimeProvider({ children }) {
  const { user } = useAuth();
  const [onlineUsers, setOnlineUsers] = useState([]);
  const [unreadMessages, setUnreadMessages] = useState(0);
  const [unreadNotifications, setUnreadNotifications] = useState(0);
  const [toast, setToast] = useState(null);
  const toastTimer = useRef(null);

  // Chota sa toast dikhata hai, 4 second baad khud gayab ho jata hai.
  function showToast(text) {
    setToast(text);
    clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToast(null), 4000);
  }

  // Shuru mein purane unread counts REST se le lo, phir socket live rakhega.
  async function loadUnreadCounts() {
    try {
      const chats = await api.get("/messages/conversations");
      const total = chats.data.conversations.reduce((sum, chat) => sum + chat.unread, 0);
      setUnreadMessages(total);
    } catch (error) {
      // Backend band ho to badge zero hi rahega, koi masla nahi.
    }
    try {
      const notes = await api.get("/notifications");
      setUnreadNotifications(notes.data.unread || 0);
    } catch (error) {
      // Wahi baat, khamoshi theek hai.
    }
  }

  // Login/logout par socket jodo ya band karo aur live events suno.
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

    // Backend connect hotay hi online list bhejta hai.
    socket.on("onlineUsers", (ids) => setOnlineUsers(ids));
    socket.on("userOnline", (id) =>
      setOnlineUsers((old) => (old.includes(id) ? old : [...old, id]))
    );
    socket.on("userOffline", (id) =>
      setOnlineUsers((old) => old.filter((onlineId) => onlineId !== id))
    );

    // Naya message aaya: agar Messages page par nahi ho to badge barhao.
    // Messages page khud bhi yahi event sun kar chat update karta hai.
    socket.on("newMessage", () => {
      if (!window.location.pathname.startsWith("/messages")) {
        setUnreadMessages((count) => count + 1);
        showToast("Naya message aaya hai");
      }
    });

    // Like/comment/follow ki live khabar: badge + toast.
    socket.on("newNotification", (notification) => {
      setUnreadNotifications((count) => count + 1);
      const name = notification.fromUser?.username || "Kisi";
      showToast(name + " " + (notification.text || "ne kuch kiya"));
    });

    // Saaf safai: user badlay ya logout ho to purane listeners hata do.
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

// Har page mein live cheezain lene ka asaan tareeqa: const { onlineUsers } = useRealtime();
export function useRealtime() {
  return useContext(RealtimeContext);
}
