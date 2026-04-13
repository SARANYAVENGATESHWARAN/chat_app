// src/context/ChatContext.jsx
import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";
import { getSocket } from "../services/socket";
import api from "../services/api";
import { useAuth } from "./AuthContext";

const ChatContext = createContext(null);

export const ChatProvider = ({ children }) => {
  const { user } = useAuth();
  const [conversations, setConversations] = useState([]);
  const [activeConversation, setActiveConversation] = useState(null);
  const [messages, setMessages] = useState({}); // { conversationId: [messages] }
  const [typingUsers, setTypingUsers] = useState({}); // { conversationId: [userIds] }
  const [onlineUsers, setOnlineUsers] = useState(new Set());
  const [loading, setLoading] = useState(false);
  const socketRef = useRef(null);

  // ── Fetch conversations list ──────────────────────────────
  const fetchConversations = useCallback(async () => {
    try {
      const { data } = await api.get("/conversations");
      setConversations(data.conversations);
    } catch (err) {
      console.error("fetchConversations error:", err);
    }
  }, []);

  // ── Fetch messages for a conversation ────────────────────
  const fetchMessages = useCallback(async (conversationId) => {
    if (messages[conversationId]) return; // Already cached
    setLoading(true);
    try {
      const { data } = await api.get(`/messages/${conversationId}`);
      setMessages((prev) => ({ ...prev, [conversationId]: data.messages }));
    } catch (err) {
      console.error("fetchMessages error:", err);
    } finally {
      setLoading(false);
    }
  }, [messages]);

  // ── Select a conversation ────────────────────────────────
  const selectConversation = useCallback(async (conversation) => {
    setActiveConversation(conversation);
    const socket = getSocket();

    // Leave previous room, join new one
    if (activeConversation?._id) socket?.emit("leaveConversation", activeConversation._id);
    socket?.emit("joinConversation", conversation._id);

    await fetchMessages(conversation._id);

    // Mark messages as read
    socket?.emit("markRead", { conversationId: conversation._id });
    await api.patch("/messages/read", { conversationId: conversation._id });

    // Reset unread count locally
    setConversations((prev) =>
      prev.map((c) =>
        c._id === conversation._id
          ? { ...c, unreadCounts: { ...c.unreadCounts, [user._id]: 0 } }
          : c
      )
    );
  }, [activeConversation, fetchMessages, user]);

  // ── Start or open a conversation with a user ─────────────
  const openConversationWithUser = useCallback(async (participantId) => {
    const { data } = await api.post("/conversations", { participantId });
    const exists = conversations.find((c) => c._id === data.conversation._id);
    if (!exists) setConversations((prev) => [data.conversation, ...prev]);
    await selectConversation(data.conversation);
    return data.conversation;
  }, [conversations, selectConversation]);

  // ── Send a text message ──────────────────────────────────
  const sendMessage = useCallback(async (content, type = "text") => {
    if (!activeConversation) return;
    const socket = getSocket();
    socket?.emit("sendMessage", {
      conversationId: activeConversation._id,
      content,
      type,
    });
  }, [activeConversation]);

  // ── Emit typing ──────────────────────────────────────────
  const emitTyping = useCallback((isTyping) => {
    if (!activeConversation) return;
    const socket = getSocket();
    socket?.emit(isTyping ? "typing" : "stopTyping", {
      conversationId: activeConversation._id,
    });
  }, [activeConversation]);

  // ── Socket event listeners ───────────────────────────────
  useEffect(() => {
    if (!user) return;
    const socket = getSocket();
    if (!socket) return;
    socketRef.current = socket;

    // New message received
    const onNewMessage = ({ message, conversationId }) => {
      setMessages((prev) => ({
        ...prev,
        [conversationId]: [...(prev[conversationId] || []), message],
      }));

      // Update last message in conversation list
      setConversations((prev) => {
        const updated = prev.map((c) => {
          if (c._id === conversationId) {
            const isActive = activeConversation?._id === conversationId;
            const isOwnMessage = message.sender._id === user._id;
            return {
              ...c,
              lastMessage: message,
              updatedAt: new Date().toISOString(),
              unreadCounts: {
                ...c.unreadCounts,
                [user._id]:
                  isActive || isOwnMessage
                    ? 0
                    : (c.unreadCounts?.[user._id] || 0) + 1,
              },
            };
          }
          return c;
        });
        // Move updated conversation to top
        const idx = updated.findIndex((c) => c._id === conversationId);
        if (idx > 0) {
          const [moved] = updated.splice(idx, 1);
          updated.unshift(moved);
        }
        return updated;
      });
    };

    // Typing indicator
    const onTyping = ({ conversationId, userId }) => {
      setTypingUsers((prev) => ({
        ...prev,
        [conversationId]: [...new Set([...(prev[conversationId] || []), userId])],
      }));
    };

    const onStopTyping = ({ conversationId, userId }) => {
      setTypingUsers((prev) => ({
        ...prev,
        [conversationId]: (prev[conversationId] || []).filter((id) => id !== userId),
      }));
    };

    // Online / offline status
    const onUserOnline = ({ userId }) => {
      setOnlineUsers((prev) => new Set([...prev, userId]));
      setConversations((prev) =>
        prev.map((c) => ({
          ...c,
          participants: c.participants.map((p) =>
            p._id === userId ? { ...p, isOnline: true } : p
          ),
        }))
      );
    };

    const onUserOffline = ({ userId, lastSeen }) => {
      setOnlineUsers((prev) => {
        const next = new Set(prev);
        next.delete(userId);
        return next;
      });
      setConversations((prev) =>
        prev.map((c) => ({
          ...c,
          participants: c.participants.map((p) =>
            p._id === userId ? { ...p, isOnline: false, lastSeen } : p
          ),
        }))
      );
    };

    // Messages read by recipient
    const onMessagesRead = ({ conversationId, readBy }) => {
      setMessages((prev) => ({
        ...prev,
        [conversationId]: (prev[conversationId] || []).map((m) => ({
          ...m,
          status: { ...m.status, [readBy]: "read" },
        })),
      }));
    };

    socket.on("newMessage", onNewMessage);
    socket.on("typing", onTyping);
    socket.on("stopTyping", onStopTyping);
    socket.on("userOnline", onUserOnline);
    socket.on("userOffline", onUserOffline);
    socket.on("messagesRead", onMessagesRead);

    return () => {
      socket.off("newMessage", onNewMessage);
      socket.off("typing", onTyping);
      socket.off("stopTyping", onStopTyping);
      socket.off("userOnline", onUserOnline);
      socket.off("userOffline", onUserOffline);
      socket.off("messagesRead", onMessagesRead);
    };
  }, [user, activeConversation]);

  // Initial fetch
  useEffect(() => {
    if (user) fetchConversations();
  }, [user, fetchConversations]);

  return (
    <ChatContext.Provider
      value={{
        conversations,
        activeConversation,
        messages,
        typingUsers,
        onlineUsers,
        loading,
        fetchConversations,
        selectConversation,
        openConversationWithUser,
        sendMessage,
        emitTyping,
        setMessages,
      }}
    >
      {children}
    </ChatContext.Provider>
  );
};

export const useChat = () => {
  const ctx = useContext(ChatContext);
  if (!ctx) throw new Error("useChat must be used inside ChatProvider");
  return ctx;
};
