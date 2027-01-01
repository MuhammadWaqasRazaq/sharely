import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import AppLayout from "../components/AppLayout";
import api from "../services/api";
import { uploadImage } from "../services/upload";
import { getSocket } from "../services/socket";
import { useAuth } from "../context/AuthContext";
import { useRealtime } from "../context/RealtimeContext";
import { sampleUsers } from "../data/sampleData";
import useMediaQuery from "../hooks/useMediaQuery";

// Messages page ab real-time hai:
// - Message socket se jata hai, doosre ki screen par foran aata hai
// - Typing indicator, online green dot, seen tick (✓✓)
// - Photo bhejna, emoji picker, reaction, apna message delete
// - Chat search aur naya message ke liye user search
// - Bari screen par list aur chat sath sath; mobile par aik waqt mein aik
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

// Chat page ki choti repeated styles.
const chatSearch =
  "mb-3 h-11 w-full rounded-full border border-line bg-surface px-5 outline-none focus:border-brand focus:bg-white dark:border-night-line dark:bg-night-surface dark:text-night-text dark:focus:border-brand dark:focus:bg-night-card";
const chatRowBase =
  "flex w-full items-center gap-3 rounded-2xl p-3 text-left hover:bg-surface dark:hover:bg-night-surface";
const composerInput =
  "h-12 min-w-0 flex-1 rounded-full border border-line bg-surface px-[19px] text-[14.5px] outline-none focus:border-brand focus:bg-white dark:border-night-line dark:bg-night-surface dark:text-night-text max-md:h-11 max-md:px-3.5";

// Time ko chota sa dikhata hai, masalan 9:41 PM.
function formatTime(dateValue) {
  if (!dateValue) return "";
  return new Date(dateValue).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function Messages() {
  const { user: me } = useAuth();
  const { onlineUsers, setUnreadMessages } = useRealtime();
  const [searchParams] = useSearchParams();
  const targetUsername = searchParams.get("user");
  const [conversations, setConversations] = useState([]);
  const [activeUser, setActiveUser] = useState(null);
  // Mobile par pehle sirf chat list dikhti hai, chat par click karne se window khulti hai.
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const isMobile = useMediaQuery("(max-width: 768px)");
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

        // If we came from a profile's "Message" button, open that user's chat.
        if (targetUsername) {
          const existing = list.find((chat) => chat.user.username === targetUsername);
          if (existing) {
            openChat(existing.user, list);
            return;
          }
          try {
            const userResponse = await api.get("/users/" + targetUsername);
            const targetUser = userResponse.data.user;
            if (targetUser) {
              setConversations((old) => [
                { user: targetUser, lastMessage: "", unread: 0 },
                ...old,
              ]);
              openChat(targetUser);
              return;
            }
          } catch (userError) {
            // Fall through to the default chat.
          }
        }

        // Bari screen par pehli chat khud khul jati hai, mobile par list hi rehti hai.
        if (list[0] && !isMobile) openChat(list[0].user, list);
      } catch (error) {
        setConversations(sampleConversations);
        if (!isMobile) {
          setActiveUser(sampleConversations[0].user);
          setMessages(sampleChat);
        }
      }
    }
    loadConversations();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMobile, targetUsername]);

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
    setMobileChatOpen(true);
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

  // Online green dot har avatar ke kone par.
  function onlineDot(userId) {
    if (!isOnline(userId)) return null;
    return (
      <span className="absolute bottom-px right-px h-[13px] w-[13px] rounded-full border-[2.5px] border-white bg-[#10b981] dark:border-night-card" />
    );
  }

  return (
    <AppLayout>
      <main className="grid min-w-0 flex-1 grid-cols-[340px_1fr] max-lg:grid-cols-[290px_1fr] max-md:block">
        {/* Left: chat list (mobile par jab chat khuli ho to chhup jati hai) */}
        <div
          className={`relative p-7 after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-gradient-to-b after:from-transparent after:via-[#e7e0f7] after:to-transparent dark:after:via-[#2e2850] max-md:p-5 max-md:after:hidden ${
            mobileChatOpen ? "max-md:hidden" : ""
          }`}
        >
          <h2 className="mb-3 text-[28px] font-bold max-md:text-[23px]">Messages</h2>
          <input
            className={chatSearch}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search chats"
          />
          <input
            className={chatSearch}
            value={newChatSearch}
            onChange={(event) => handleNewChatSearch(event.target.value)}
            placeholder="Search users"
          />
          {searchResults.map((person) => (
            <button key={person._id} className={chatRowBase} onClick={() => startChat(person)}>
              <span className="relative inline-flex flex-none">
                <img src={person.profilePic || "/images/image_1.jpg"} alt={person.username} className="h-12 w-12 rounded-full object-cover" />
                {onlineDot(person._id)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[14.5px] font-extrabold">{person.username}</div>
                <div className="truncate text-[12.5px] text-[#9ca3af]">{person.fullName}</div>
              </div>
            </button>
          ))}

          {visibleConversations.map((conversation) => (
            <button
              key={conversation.user._id}
              className={`${chatRowBase} ${
                activeUser?._id === conversation.user._id ? "bg-surface dark:bg-night-surface" : ""
              }`}
              onClick={() => openChat(conversation.user)}
            >
              <span className="relative inline-flex flex-none">
                <img
                  src={conversation.user.profilePic || "/images/image_1.jpg"}
                  alt={conversation.user.username}
                  className="h-12 w-12 rounded-full object-cover"
                />
                {onlineDot(conversation.user._id)}
              </span>
              <div className="min-w-0 flex-1">
                <div className="text-[14.5px] font-extrabold">{conversation.user.username}</div>
                <div className="truncate text-[12.5px] text-[#9ca3af]">
                  {typingUserId === String(conversation.user._id)
                    ? "typing..."
                    : conversation.lastMessage}
                </div>
              </div>
              {conversation.unread > 0 && (
                <span className="ml-auto flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-brand px-1.5 text-xs font-extrabold text-white">
                  {conversation.unread}
                </span>
              )}
            </button>
          ))}
        </div>

        {/* Right: khuli chat (mobile par chhupi rehti hai jab tak chat na khule) */}
        <div
          className={`relative flex min-h-screen min-w-0 flex-1 flex-col after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-px after:bg-gradient-to-b after:from-transparent after:via-[#e7e0f7] after:to-transparent dark:after:via-[#2e2850] max-md:h-[calc(100dvh-118px)] max-md:min-h-0 max-md:after:hidden ${
            mobileChatOpen ? "" : "max-md:hidden"
          }`}
        >
          {activeUser && (
            <>
              <div className="flex items-center gap-3 bg-gradient-to-b from-white to-surface/40 px-6 py-[18px] max-md:px-3.5 max-md:py-3 dark:from-night-card dark:to-night-card/40">
                <button
                  type="button"
                  className="hidden h-[38px] w-[38px] flex-none items-center justify-center rounded-full border border-line bg-surface text-[19px] font-extrabold text-ink dark:border-night-line dark:bg-night-surface dark:text-night-text max-md:inline-flex"
                  onClick={() => setMobileChatOpen(false)}
                  aria-label="Chat list par wapis jao"
                >
                  ←
                </button>
                <span className="relative inline-flex flex-none">
                  <img
                    src={activeUser.profilePic || "/images/image_1.jpg"}
                    alt={activeUser.username}
                    className="h-11 w-11 rounded-full object-cover"
                  />
                  {onlineDot(activeUser._id)}
                </span>
                <div className="min-w-0">
                  <div className="truncate text-[14.5px] font-extrabold">{activeUser.username}</div>
                  <div className="text-[12.5px] text-[#9ca3af]">
                    {activeIsTyping
                      ? "typing..."
                      : isOnline(activeUser._id)
                        ? "Active now"
                        : "Offline"}
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col gap-2.5 overflow-y-auto bg-gradient-to-b from-surface/30 to-transparent p-6 max-md:p-3.5">
                {messages.map((message) => (
                  <div
                    key={message._id}
                    className={`group flex min-w-0 max-w-[72%] flex-col max-md:max-w-[85%] max-[520px]:max-w-[92%] ${
                      message.mine ? "items-end self-end" : "items-start self-start"
                    }`}
                  >
                    <div
                      className={`min-w-0 max-w-full rounded-[18px] px-4 py-2.5 text-[14.5px] leading-[1.45] max-md:text-sm ${
                        message.mine
                          ? "rounded-br-[5px] bg-brand text-white shadow-[0_6px_18px_rgba(124,58,237,0.22)]"
                          : "rounded-bl-[5px] border border-[#e9e4f7] bg-white text-ink shadow-[0_2px_8px_rgba(60,10,90,0.05)] dark:border-night-line dark:bg-night-surface dark:text-night-text"
                      }`}
                    >
                      {message.isDeleted ? (
                        <span className={message.mine ? "italic text-white/75" : "italic text-muted dark:text-night-muted"}>
                          This message was deleted
                        </span>
                      ) : (
                        <>
                          {message.storyImage && (
                            <img
                              className="mb-2 block w-[120px] max-w-full rounded-xl object-cover"
                              src={message.storyImage}
                              alt="Story"
                            />
                          )}
                          {message.image && (
                            <img
                              className="mb-2 block w-[240px] max-w-full rounded-xl object-cover max-md:w-[200px]"
                              src={message.image}
                              alt="Photo"
                            />
                          )}
                          {message.text && (
                            <span className="block whitespace-pre-wrap break-words">{message.text}</span>
                          )}
                        </>
                      )}
                      <span
                        className={`mt-1 flex items-center justify-end gap-1 text-[10.5px] leading-none ${
                          message.mine ? "text-white/75" : "text-muted dark:text-night-muted"
                        }`}
                      >
                        {formatTime(message.createdAt)}
                        {message.mine && !message.isDeleted && (
                          <span className={message.isRead ? "font-bold text-[#bae6fd]" : ""}>
                            {message.isRead ? "✓✓" : "✓"}
                          </span>
                        )}
                      </span>
                    </div>

                    {message.reactions?.length > 0 && (
                      <div className="-mt-2 rounded-full border border-line bg-white px-[9px] py-0.5 text-[13px] shadow-sm dark:border-night-line dark:bg-night-card">
                        {message.reactions.map((reaction, index) => (
                          <span key={index}>{reaction.emoji}</span>
                        ))}
                      </div>
                    )}

                    {/* Hover par (mobile par hamesha) React/Delete buttons */}
                    {!message.isDeleted && (
                      <div className="mt-1 flex gap-2.5 opacity-0 transition-opacity duration-150 group-hover:opacity-100 max-md:opacity-100">
                        <button
                          className="bg-transparent p-0 text-xs font-bold text-[#9ca3af]"
                          onClick={() => setReactingTo(reactingTo === message._id ? null : message._id)}
                        >
                          React
                        </button>
                        {message.mine && (
                          <button
                            className="bg-transparent p-0 text-xs font-bold text-[#9ca3af]"
                            onClick={() => handleDelete(message)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                    {reactingTo === message._id && (
                      <div className="mt-1.5 flex gap-1.5 rounded-full border border-line bg-white px-3 py-[7px] shadow-[0_10px_30px_rgba(124,58,237,0.14)] dark:border-night-line dark:bg-night-card">
                        {REACTION_EMOJIS.map((emoji) => (
                          <button key={emoji} className="bg-transparent text-xl" onClick={() => handleReact(message, emoji)}>
                            {emoji}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                ))}
                {activeIsTyping && (
                  <div className="self-start rounded-[18px] rounded-bl-[5px] border border-[#e9e4f7] bg-white px-4 py-2.5 text-sm italic text-muted shadow-[0_2px_8px_rgba(60,10,90,0.05)] dark:border-night-line dark:bg-night-surface dark:text-night-muted">
                    typing...
                  </div>
                )}
                <div ref={messagesEndRef} />
              </div>

              {showEmoji && (
                <div className="mx-6 mb-1 flex flex-wrap gap-1.5 self-start rounded-[18px] border border-line bg-white px-3 py-[7px] shadow-[0_10px_30px_rgba(124,58,237,0.14)] max-md:mx-3 dark:border-night-line dark:bg-night-card">
                  {EMOJIS.map((emoji) => (
                    <button
                      key={emoji}
                      type="button"
                      className="bg-transparent text-xl"
                      onClick={() => setText(text + emoji)}
                    >
                      {emoji}
                    </button>
                  ))}
                </div>
              )}

              <form
                className="flex items-center gap-3 bg-gradient-to-t from-surface/50 to-transparent px-6 py-[18px] max-md:gap-2 max-md:px-3 max-md:py-2.5"
                onSubmit={handleSend}
              >
                <button
                  type="button"
                  className="bg-transparent p-0.5 text-[22px] max-[520px]:text-xl"
                  onClick={() => setShowEmoji(!showEmoji)}
                  aria-label="Emoji"
                >
                  😊
                </button>
                <button
                  type="button"
                  className="bg-transparent p-0.5 text-[22px] max-[520px]:text-xl"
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
                  className={composerInput}
                  value={text}
                  onChange={(event) => handleTyping(event.target.value)}
                  placeholder="Message..."
                />
                <button
                  type="submit"
                  className="h-12 rounded-full bg-gradient-to-r from-brand to-coral px-[26px] font-extrabold text-white max-md:h-11 max-md:px-4 max-[520px]:px-3.5"
                >
                  Send
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </AppLayout>
  );
}

export default Messages;
