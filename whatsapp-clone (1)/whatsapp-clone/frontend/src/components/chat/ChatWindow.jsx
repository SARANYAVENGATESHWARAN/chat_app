// src/components/chat/ChatWindow.jsx
import { useEffect, useRef, useState, useCallback } from "react";
import { useChat } from "../../context/ChatContext";
import { useAuth } from "../../context/AuthContext";
import MessageBubble from "./MessageBubble";
import MessageInput from "./MessageInput";
import Avatar from "../common/Avatar";
import { ArrowLeft, Phone, Video, Search, MoreVertical } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function ChatWindow({ onBack }) {
  const { user } = useAuth();
  const { activeConversation, messages, typingUsers, loading } = useChat();
  const messagesEndRef = useRef(null);
  const containerRef = useRef(null);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const convId = activeConversation?._id;
  const convMessages = messages[convId] || [];
  const isTyping = (typingUsers[convId] || []).length > 0;

  // Get the other participant
  const otherParticipant = activeConversation?.participants?.find(
    (p) => p._id !== user._id
  );

  // Auto-scroll to bottom on new messages
  useEffect(() => {
    scrollToBottom("smooth");
  }, [convMessages.length, isTyping]);

  const scrollToBottom = (behavior = "smooth") => {
    messagesEndRef.current?.scrollIntoView({ behavior });
  };

  // Show scroll-to-bottom button when scrolled up
  const handleScroll = () => {
    const el = containerRef.current;
    if (!el) return;
    const distFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    setShowScrollBtn(distFromBottom > 300);
  };

  // Group messages by date
  const groupedMessages = groupMessagesByDate(convMessages);

  if (!activeConversation) return null;

  return (
    <div className="flex flex-col h-full">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="flex items-center gap-3 px-4 py-3 bg-chat-header border-b border-chat-border flex-shrink-0">
        {/* Mobile back button */}
        <button
          onClick={onBack}
          className="md:hidden p-1 text-gray-400 hover:text-white transition-colors"
        >
          <ArrowLeft size={22} />
        </button>

        <Avatar
          src={otherParticipant?.avatar}
          name={otherParticipant?.username}
          size="sm"
          isOnline={otherParticipant?.isOnline}
        />

        <div className="flex-1 min-w-0">
          <p className="text-white font-medium text-sm">{otherParticipant?.username}</p>
          <p className="text-xs text-gray-400">
            {otherParticipant?.isOnline
              ? "online"
              : otherParticipant?.lastSeen
              ? `last seen ${formatDistanceToNow(new Date(otherParticipant.lastSeen), { addSuffix: true })}`
              : "offline"}
          </p>
        </div>

        <div className="flex items-center gap-1">
          <button className="p-2 text-gray-400 hover:text-white hover:bg-chat-sidebarHover rounded-full transition-colors">
            <Video size={20} />
          </button>
          <button className="p-2 text-gray-400 hover:text-white hover:bg-chat-sidebarHover rounded-full transition-colors">
            <Phone size={20} />
          </button>
          <button className="p-2 text-gray-400 hover:text-white hover:bg-chat-sidebarHover rounded-full transition-colors">
            <Search size={20} />
          </button>
          <button className="p-2 text-gray-400 hover:text-white hover:bg-chat-sidebarHover rounded-full transition-colors">
            <MoreVertical size={20} />
          </button>
        </div>
      </div>

      {/* ── Messages Area ────────────────────────────────────── */}
      <div
        ref={containerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto chat-bg px-4 py-4 space-y-1"
      >
        {loading ? (
          <div className="flex justify-center items-center h-full">
            <div className="flex gap-1">
              <span className="typing-dot" />
              <span className="typing-dot" />
              <span className="typing-dot" />
            </div>
          </div>
        ) : convMessages.length === 0 ? (
          <div className="flex justify-center items-center h-full">
            <div className="bg-yellow-900/30 text-yellow-200/70 text-xs px-4 py-2 rounded-full">
              🔒 Messages are end-to-end encrypted
            </div>
          </div>
        ) : (
          groupedMessages.map(({ date, msgs }) => (
            <div key={date}>
              {/* Date separator */}
              <div className="flex justify-center my-4">
                <span className="bg-chat-header text-gray-400 text-xs px-3 py-1 rounded-full">
                  {date}
                </span>
              </div>
              {msgs.map((message, idx) => (
                <MessageBubble
                  key={message._id}
                  message={message}
                  isOwn={message.sender?._id === user._id || message.sender === user._id}
                  showAvatar={
                    idx === 0 ||
                    msgs[idx - 1]?.sender?._id !== message.sender?._id
                  }
                />
              ))}
            </div>
          ))
        )}

        {/* Typing indicator */}
        {isTyping && (
          <div className="flex items-end gap-2 mt-2 fade-in">
            <Avatar
              src={otherParticipant?.avatar}
              name={otherParticipant?.username}
              size="xs"
            />
            <div className="bg-chat-incoming rounded-2xl rounded-bl-none px-4 py-3">
              <div className="flex gap-1 items-center h-4">
                <span className="typing-dot" />
                <span className="typing-dot" />
                <span className="typing-dot" />
              </div>
            </div>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Scroll to bottom button */}
      {showScrollBtn && (
        <button
          onClick={() => scrollToBottom()}
          className="absolute bottom-24 right-6 w-10 h-10 bg-chat-header rounded-full shadow-lg flex items-center justify-center text-gray-300 hover:text-white border border-chat-border transition-colors z-10"
        >
          ↓
        </button>
      )}

      {/* ── Input ────────────────────────────────────────────── */}
      <MessageInput conversationId={convId} />
    </div>
  );
}

// ── Utility: group messages by date ──────────────────────────
function groupMessagesByDate(messages) {
  const groups = {};
  messages.forEach((msg) => {
    const d = new Date(msg.createdAt);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    let label;
    if (d.toDateString() === today.toDateString()) label = "Today";
    else if (d.toDateString() === yesterday.toDateString()) label = "Yesterday";
    else label = d.toLocaleDateString("en-US", { day: "numeric", month: "long", year: "numeric" });

    if (!groups[label]) groups[label] = [];
    groups[label].push(msg);
  });

  return Object.entries(groups).map(([date, msgs]) => ({ date, msgs }));
}
