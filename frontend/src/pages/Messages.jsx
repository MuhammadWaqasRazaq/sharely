import { useEffect, useRef, useState } from "react";
import Sidebar from "../components/Sidebar";
import api from "../services/api";
import { uploadImage } from "../services/upload";
import { getSocket } from "../services/socket";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";
import { sampleUsers } from "../data/sampleData";

// Messages page ab real-time hai:
// - Message socket se jata hai, doosre ki screen par foran aata hai
// - Typing indicator, online green dot, seen tick (✓✓)
// - Photo bhejna, emoji picker, reaction, apna message delete
// - Chat search aur naya message ke liye user search
// Socket band ho to REST API fallback se message phir bhi chala jata hai.

const sampleConversations = [
  { user: sampleUsers[2], lastMessage: "Maya, tumhari Kyoto wali post boht achi thi!", unread: 2 },
  { user: sampleUsers[1], lastMessage: "Next shoot kab plan karen?", unread: 1 },
  { user: sampleUsers[3], lastMessage: "Waves wali reel dekhna", unread: 0 },
];

const sampleChat = [
  { _id: "m1", text: "Maya, tumhari Kyoto wali post boht achi thi!", mine: false, reactions: [] },
  { _id: "m2", text: "Thank you Elena, tumhari Big Sur wali bhi kamaal hai", mine: true, isRead: true, reactions: [] },
  { _id: "m3", text: "Kal coffee par milte hain, nayi photos dikhaungi", mine: false, reactions: [] },
];

const EMOJIS = ["😀", "😂", "😍", "🥰", "😎", "🤔", "👍", "❤️", "🔥", "🎉", "😢", "🙏"];
const REACTION_EMOJIS = ["❤️", "😂", "😮", "😢", "👍"];

// Time ko chota sa dikhata hai, masalan 9:41 PM.
function formatTime(dateValue) {
  if (!dateValue) return "";
  return new Date(dateValue).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function Messages() {
  const { user: me } = useAuth();
  const { onlineUsers, setUnreadMessages } = useRealtime();
  const [conversations, setConversations] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  const [messages, setMessages] = useState([]);
  const [text, setText] = useState("");
  const [search, setSearch] = useState("");
  const [newChatSearch, setNewChatSearch] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [showEmoji, setShowEmoji] = useState(false);
  const [typingUserId, setTypingUserId] = useState(null);
  const [reactingTo, setReactingTo] = useState(null);
  const typingTimer = useRef(null);
  const messagesEndRef = useRef(null);
  const photoInputRef = useRef(null);
  // Socket listener ko hamesha taza activeUser chahiye, is liye ref mein rakha hai.
  const activeUserRef = useRef(null);
  activeUserRef.current = activeUser;

  const isOnline = (userId) => onlineUsers.includes(String(userId));

  // Page khulne par chat list mangta hai, khaali ho to sample chats dikhata hai.
  useEffect(() => {
    async function loadConversations() {
      try {
        const response = await api.get("/messages/conversations");
        const list =
          response.data.conversations.length > 0 ? response.data.conversations : sampleConversations;
        setConversations(list);
        if (list[0]) openChat(list[0].user, list);
      } catch (error) {
        setConversations(sampleConversations);
        setActiveUser(sampleConversations[0].user);
        setMessages(sampleChat);
      }
    }
    loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Socket ke live events: naya message, typing, seen, delete, reaction.
  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    // Naya message aaya: khuli chat ka hai to foran dikhao aur seen batao,
    // warna chat list mein unread badge barhao.
    function onNewMessage(message) {
      const senderId = String(message.sender);
      if (activeUserRef.current && String(activeUserRef.current._id) === senderId) {
        setMessages((old) => [...old, { ...message, mine: false }]);
        socket.emit("messageSeen", senderId);
      } else {
        setConversations((old) =>
          old.map((chat) =>
            String(chat.user._id) === senderId
              ? { ...chat, lastMessage: message.text || "Photo", unread: chat.unread + 1 }
              : chat
          )
        );
      }
    }
    // Doosra likh raha hai to "typing..." dikhao.
    function onTyping(userId) {
      setTypingUserId(String(userId));
    }
    function onStopTyping() {
      setTypingUserId(null);
    }
    // Mere bheje messages seen ho gaye, tick neelay kar do.
    function onSeen() {
      setMessages((old) => old.map((message) => ({ ...message, isRead: true })));
    }
    // Doosre ne apna message delete kiya, yahan bhi "deleted" dikhao.
    function onDeleted(messageId) {
      setMessages((old) =>
        old.map((message) =>
          String(message._id) === String(messageId)
            ? { ...message, isDeleted: true, text: "", image: "" }
            : message
        )
      );
    }
    // Reaction badla, us message par naya reaction dikhao.
    function onReaction({ messageId, reactions }) {
      setMessages((old) =>
        old.map((message) =>
          String(message._id) === String(messageId) ? { ...message, reactions } : message
        )
      );
    }

    socket.on("newMessage", onNewMessage);
    socket.on("typing", onTyping);
    socket.on("stopTyping", onStopTyping);
    socket.on("messageSeen", onSeen);
    socket.on("messageDeleted", onDeleted);
    socket.on("messageReaction", onReaction);
    return () => {
      socket.off("newMessage", onNewMessage);
      socket.off("typing", onTyping);
      socket.off("stopTyping", onStopTyping);
      socket.off("messageSeen", onSeen);
      socket.off("messageDeleted", onDeleted);
      socket.off("messageReaction", onReaction);
    };
  }, []);

  // Naya message aane par chat khud neechay scroll ho jaye.
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, typingUserId]);

  // Kisi chat par click karne se us user ke messages load hote hain
  // aur us chat ka unread badge khatam ho jata hai.
  async function openChat(person, currentList) {
    setActiveUser(person);
    setConversations((old) =>
      (currentList || old).map((chat) =>
        String(chat.user._id) === String(person._id) ? { ...chat, unread: 0 } : chat
      )
    );
    try {
      const response = await api.get("/messages/" + person._id);
      setMessages(
        response.data.messages.map((message) => ({
          ...message,
          mine: String(message.sender) === String(me?._id),
        }))
      );
      // Sidebar badge bhi taza kar do.
      const chats = await api.get("/messages/conversations");
      setUnreadMessages(chats.data.conversations.reduce((sum, chat) => sum + chat.unread, 0));
    } catch (error) {
      setMessages(sampleChat);
    }
  }

  // Message bhejna: pehle socket se (real-time), socket na ho to REST se.
  // Screen par message foran dikhta hai, backend se tasdeeq aane par
  // asal ID lag jati hai taake delete/react kaam kare.
  async function sendChatMessage(payload) {
    const tempId = "temp-" + Date.now();
    setMessages((old) => [...old, { _id: tempId, ...payload, mine: true, reactions: [] }]);

    const socket = getSocket();
    if (socket && socket.connected && !String(activeUser._id).startsWith("sample")) {
      socket.emit(
        "sendMessage",
        { receiverId: activeUser._id, text: payload.text || "", image: payload.image || "" },
        (ack) => {
          if (ack && ack.success) {
            setMessages((old) =>
              old.map((message) =>
                message._id === tempId ? { ...ack.message, mine: true } : message
              )
            );
          }
        }
      );
      return;
    }
    try {
      const response = await api.post("/messages/" + activeUser._id, payload);
      setMessages((old) =>
        old.map((message) =>
          message._id === tempId ? { ...response.data.message, mine: true } : message
        )
      );
    } catch (error) {
      // Sample chat par message sirf screen par rehta hai.
    }
  }

  // Send button / Enter: likha hua message bhejta hai.
  function handleSend(event) {
    event.preventDefault();
    if (!text.trim() || !activeUser) return;
    sendChatMessage({ text: text.trim() });
    setText("");
    setShowEmoji(false);
    getSocket()?.emit("stopTyping", activeUser._id);
  }

  // Photo bhejna: pehle upload, phir photo message.
  async function handlePhoto(event) {
    const file = event.target.files[0];
    if (!file) return;
    try {
      const imageUrl = await uploadImage(file);
      sendChatMessage({ image: imageUrl, text: "" });
    } catch (error) {
      alert("Photo nahi gayi, backend chal raha hai?");
    }
    event.target.value = "";
  }

  // Likhne par doosre ko typing batao, 1.5 second rukne par band batao.
  function handleTyping(value) {
    setText(value);
    const socket = getSocket();
    if (!socket || !activeUser) return;
    socket.emit("typing", activeUser._id);
    clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => socket.emit("stopTyping", activeUser._id), 1500);
  }

  // Apna message delete karna.
  async function handleDelete(message) {
    setMessages((old) =>
      old.map((item) =>
        item._id === message._id ? { ...item, isDeleted: true, text: "", image: "" } : item
      )
    );
    try {
      await api.delete("/messages/message/" + message._id);
    } catch (error) {
      // Sample message sirf screen se delete hota hai.
    }
  }

  // Message par emoji reaction lagana ya hatana.
  async function handleReact(message, emoji) {
    setReactingTo(null);
    try {
      const response = await api.post("/messages/message/" + message._id + "/react", { emoji });
      setMessages((old) =>
        old.map((item) =>
          item._id === message._id ? { ...item, reactions: response.data.reactions } : item
        )
      );
    } catch (error) {
      // Sample message par reaction sirf screen par dikhta hai.
      setMessages((old) =>
        old.map((item) =>
          item._id === message._id
            ? { ...item, reactions: [{ user: me?._id, emoji }] }
            : item
        )
      );
    }
  }

  // Naye message ke liye user search karna.
  async function handleNewChatSearch(value) {
    setNewChatSearch(value);
    if (!value.trim()) {
      setSearchResults([]);
      return;
    }
    try {
      const response = await api.get("/users/search?q=" + encodeURIComponent(value));
      setSearchResults(response.data.users.filter((person) => String(person._id) !== String(me?._id)));
    } catch (error) {
      setSearchResults(
        sampleUsers.filter((person) =>
          person.username.toLowerCase().includes(value.toLowerCase())
        )
      );
    }
  }

  // Search se user chuna: chat kholo, list mein na ho to jod do.
  function startChat(person) {
    setNewChatSearch("");
    setSearchResults([]);
    if (!conversations.some((chat) => String(chat.user._id) === String(person._id))) {
      setConversations((old) => [{ user: person, lastMessage: "", unread: 0 }, ...old]);
    }
    openChat(person);
  }

  const visibleConversations = conversations.filter((chat) =>
    chat.user.username.toLowerCase().includes(search.toLowerCase())
  );
  const activeIsTyping = activeUser && typingUserId === String(activeUser._id);

  return (
    <div className="app-layout">
      <Sidebar />
      <main className="messages-layout">
        <div className="chat-list">
          <h2 className="page-title">Messages</h2>
          <input
            className="search-input chat-search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search chats"
          />
          <input
            className="search-input chat-search"
            value={newChatSearch}
            onChange={(event) => handleNewChatSearch(event.target.value)}
            placeholder="New message: user search karo"
          />
          {searchResults.map((person) => (
            <button key={person._id} className="chat-row" onClick={() => startChat(person)}>
              <span className="avatar-wrap">
                <img src={person.profilePic || "/images/image_1.jpg"} alt={person.username} />
                {isOnline(person._id) && <span className="online-dot" />}
              </span>
              <div className="chat-row-text">
                <div className="people-username">{person.username}</div>
                <div className="people-subtitle">{person.fullName}</div>
              </div>
            </button>
          ))}

          {visibleConversations.map((conversation) => (
            <button
              key={conversation.user._id}
              className={
                activeUser?._id === conversation.user._id ? "chat-row active" : "chat-row"
              }
              onClick={() => openChat(conversation.user)}
            >
              <span className="avatar-wrap">
                <img src={conversation.user.profilePic || "/images/image_1.jpg"} alt={conversation.user.username} />
                {isOnline(conversation.user._id) && <span className="online-dot" />}
              </span>
              <div className="chat-row-text">
                <div className="people-username">{conversation.user.username}</div>
                <div className="people-subtitle">
                  {typingUserId === String(conversation.user._id)
                    ? "typing..."
                    : conversation.lastMessage}
                </div>
              </div>
              {conversation.unread > 0 && <span className="nav-badge">{conversation.unread}</span>}
            </button>
          ))}
        </div>

        <div className="chat-window">
          {activeUser && (
            <>
              <div className="chat-header">
                <span className="avatar-wrap">
                  <img src={activeUser.profilePic || "/images/image_1.jpg"} alt={activeUser.username} />
                  {isOnline(activeUser._id) && <span className="online-dot" />}
                </span>
                <div>
                  <div className="people-username">{activeUser.username}</div>
                  <div className="people-subtitle">
                    {activeIsTyping
                      ? "typing..."
                      : isOnline(activeUser._id)
                        ? "Active now"
                        : "Offline"}
                  </div>
                </div>
              </div>

              <div className="chat-messages">
                {messages.map((message) => (
                  <div key={message._id} className={message.mine ? "bubble-wrap mine" : "bubble-wrap"}>
                    <div className={message.mine ? "bubble mine" : "bubble"}>
                      {message.isDeleted ? (
                        <i>This message was deleted</i>
                      ) : (
                        <>
                          {message.storyImage && (
                            <img className="bubble-story-photo" src={message.storyImage} alt="Story" />
                          )}
                          {message.image && (
                            <img className="bubble-photo" src={message.image} alt="Photo" />
                          )}
                          {message.text}
                        </>
                      )}
                      <span className="bubble-meta">
                        {formatTime(message.createdAt)}
                        {message.mine && !message.isDeleted && (
                          <span className={message.isRead ? "seen-tick seen" : "seen-tick"}>
                            {message.isRead ? " ✓✓" : " ✓"}
                          </span>
                        )}
                      </span>
                    </div>

                    {message.reactions?.length > 0 && (
                      <div className="bubble-reactions">
                        {message.reactions.map((reaction, index) => (
                          <span key={index}>{reaction.emoji}</span>
                        ))}
                      </div>
                    )}

                    {!message.isDeleted && (
                      <div className="bubble-actions">
                        <button onClick={() => setReactingTo(reactingTo === message._id ? null : message._id)}>
                          React
                        </button>
                        {message.mine && <button onClick={() => handleDelete(message)}>Delete</button>}
                      </div>
                    )}
                    {reactingTo === message._id && (
                      <div className="reaction-picker">
                        {REACTION_EMOJIS.map((emoji) => (
                          <button key={emoji} onClick={() => handleReact(message, emoji)}>
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {activeIsTyping && <div className="bubble typing-bubble">typing...</div>}
                <div ref={messagesEndRef} />
              </div>

              {showEmoji && (
                <div className="emoji-picker">
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      onClick={() => setText(text + emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              <form className="chat-composer" onSubmit={handleSend}>
                <button
                  type="button"
                  className="composer-icon"
                  onClick={() => setShowEmoji(!showEmoji)}
                  aria-label="Emoji"
                >
                  😊
                </button>
                <button
                  type="button"
                  className="composer-icon"
                  onClick={() => photoInputRef.current?.click()}
                  aria-label="Photo bhejo"
                >
                  📷
                </button>
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/*"
                  hidden
                  onChange={handlePhoto}
                />
                <input
                  value={text}
                  onChange={(event) => handleTyping(event.target.value)}
                  placeholder="Message..."
                />
                <button type="submit">Send</button>
              </form>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default Messages;
