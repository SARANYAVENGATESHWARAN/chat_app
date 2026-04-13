// src/components/chat/MessageBubble.jsx
import { useState } from "react";
import { format } from "date-fns";
import { Check, CheckCheck, Download, FileText, Trash2 } from "lucide-react";
import Avatar from "../common/Avatar";
import api from "../../services/api";
import toast from "react-hot-toast";
import { useAuth } from "../../context/AuthContext";
import { useChat } from "../../context/ChatContext";

export default function MessageBubble({ message, isOwn, showAvatar }) {
  const { user } = useAuth();
  const { activeConversation, setMessages } = useChat();
  const [imgLoaded, setImgLoaded] = useState(false);
  const [showActions, setShowActions] = useState(false);

  const time = message.createdAt
    ? format(new Date(message.createdAt), "HH:mm")
    : "";

  // Determine read status for own messages
  const getStatusIcon = () => {
    if (!isOwn) return null;
    const statuses = Object.values(message.status || {});
    if (statuses.includes("read")) return <CheckCheck size={14} className="text-blue-400" />;
    if (statuses.includes("delivered")) return <CheckCheck size={14} className="text-gray-400" />;
    return <Check size={14} className="text-gray-400" />;
  };

  const handleDelete = async () => {
    try {
      await api.delete(`/messages/${message._id}`);
      setMessages((prev) => ({
        ...prev,
        [activeConversation._id]: prev[activeConversation._id].map((m) =>
          m._id === message._id
            ? { ...m, isDeleted: true, content: "This message was deleted." }
            : m
        ),
      }));
    } catch {
      toast.error("Could not delete message");
    }
  };

  if (message.isDeleted) {
    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"} mb-1`}>
        <div className="bg-gray-700/50 italic text-gray-500 text-xs px-3 py-2 rounded-xl max-w-xs">
          🚫 This message was deleted
        </div>
      </div>
    );
  }

  return (
    <div
      className={`flex items-end gap-2 mb-1 group ${isOwn ? "flex-row-reverse" : "flex-row"}`}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      {/* Avatar (incoming only) */}
      {!isOwn && (
        <div className="w-7 flex-shrink-0">
          {showAvatar && (
            <Avatar src={message.sender?.avatar} name={message.sender?.username} size="xs" />
          )}
        </div>
      )}

      {/* Bubble */}
      <div className={`relative max-w-[75%] md:max-w-sm lg:max-w-md`}>
        <div
          className={`
            rounded-2xl px-3 py-2 shadow-sm
            ${isOwn
              ? "bg-chat-outgoing rounded-br-none msg-tail-out"
              : "bg-chat-incoming rounded-bl-none msg-tail-in"
            }
          `}
        >
          {/* Image message */}
          {message.type === "image" && message.media?.url && (
            <div className="mb-1">
              {!imgLoaded && (
                <div className="w-48 h-32 bg-gray-700 rounded-lg animate-pulse" />
              )}
              <img
                src={message.media.url}
                alt="sent image"
                className={`rounded-lg max-w-full max-h-64 object-cover cursor-pointer ${imgLoaded ? "block" : "hidden"}`}
                onLoad={() => setImgLoaded(true)}
                onClick={() => window.open(message.media.url, "_blank")}
              />
            </div>
          )}

          {/* File message */}
          {message.type === "file" && message.media && (
            <a
              href={message.media.url}
              download={message.media.fileName}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-3 bg-black/20 rounded-lg px-3 py-2 mb-1 hover:bg-black/30 transition-colors"
            >
              <FileText size={24} className="text-gray-300 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-white text-xs font-medium truncate">
                  {message.media.fileName || "File"}
                </p>
                <p className="text-gray-400 text-xs">
                  {message.media.fileSize
                    ? `${(message.media.fileSize / 1024).toFixed(1)} KB`
                    : ""}
                </p>
              </div>
              <Download size={16} className="text-gray-300 flex-shrink-0" />
            </a>
          )}

          {/* Text content */}
          {message.content && (
            <p className="text-white text-sm leading-relaxed break-words whitespace-pre-wrap">
              {message.content}
            </p>
          )}

          {/* Time + status */}
          <div className={`flex items-center gap-1 mt-0.5 ${isOwn ? "justify-end" : "justify-start"}`}>
            <span className="text-[10px] text-gray-400">{time}</span>
            {getStatusIcon()}
          </div>
        </div>

        {/* Delete action (own messages only) */}
        {isOwn && showActions && (
          <button
            onClick={handleDelete}
            className="absolute -left-8 top-1/2 -translate-y-1/2 p-1.5 bg-chat-header rounded-full text-gray-400 hover:text-red-400 shadow-md opacity-0 group-hover:opacity-100 transition-opacity"
          >
            <Trash2 size={14} />
          </button>
        )}
      </div>
    </div>
  );
}
