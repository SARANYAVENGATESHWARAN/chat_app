// src/components/chat/MessageInput.jsx
import { useState, useRef, useCallback, useEffect } from "react";
import { useChat } from "../../context/ChatContext";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import toast from "react-hot-toast";
import {
  Smile, Paperclip, Mic, Send, Image, FileText, X
} from "lucide-react";

export default function MessageInput({ conversationId }) {
  const { sendMessage, emitTyping, setMessages } = useChat();
  const { user } = useAuth();
  const [text, setText] = useState("");
  const [uploading, setUploading] = useState(false);
  const [showAttachMenu, setShowAttachMenu] = useState(false);
  const [preview, setPreview] = useState(null); // { file, url, type }
  const inputRef = useRef(null);
  const fileRef = useRef(null);
  const imageRef = useRef(null);
  const typingTimeout = useRef(null);
  const isTypingRef = useRef(false);

  // Focus input on mount
  useEffect(() => {
    inputRef.current?.focus();
  }, [conversationId]);

  // Typing indicator logic
  const handleTyping = (value) => {
    setText(value);
    if (!isTypingRef.current) {
      isTypingRef.current = true;
      emitTyping(true);
    }
    clearTimeout(typingTimeout.current);
    typingTimeout.current = setTimeout(() => {
      isTypingRef.current = false;
      emitTyping(false);
    }, 1500);
  };

  // Stop typing on unmount
  useEffect(() => {
    return () => {
      clearTimeout(typingTimeout.current);
      emitTyping(false);
    };
  }, []);

  // Handle send text
  const handleSend = useCallback(async () => {
    const trimmed = text.trim();
    if (!trimmed && !preview) return;

    // If there's a file preview, upload it first
    if (preview) {
      await uploadMedia(preview.file, preview.type);
      setPreview(null);
      return;
    }

    sendMessage(trimmed);
    setText("");
    emitTyping(false);
    isTypingRef.current = false;
    clearTimeout(typingTimeout.current);
  }, [text, preview, sendMessage, emitTyping]);

  // Keyboard send (Enter, Shift+Enter for newline)
  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  // File/image picker change
  const handleFileChange = (e, type) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setShowAttachMenu(false);

    const url = URL.createObjectURL(file);
    setPreview({ file, url, type });
    e.target.value = ""; // Reset input
  };

  // Upload media to backend → Cloudinary
  const uploadMedia = async (file, type) => {
    setUploading(true);
    const formData = new FormData();
    formData.append(type === "image" ? "image" : "file", file);
    formData.append("conversationId", conversationId);

    try {
      const endpoint = type === "image" ? "/upload/image" : "/upload/file";
      const { data } = await api.post(endpoint, formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });

      // Optimistically add message to UI (already done via socket event from server)
      // data.message is already emitted via socket, but add locally just in case
      setMessages((prev) => {
        const existing = prev[conversationId] || [];
        const alreadyExists = existing.some((m) => m._id === data.message._id);
        if (alreadyExists) return prev;
        return { ...prev, [conversationId]: [...existing, data.message] };
      });
    } catch (err) {
      toast.error(err.response?.data?.message || "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="bg-chat-header border-t border-chat-border px-4 py-3 flex-shrink-0">
      {/* File preview bar */}
      {preview && (
        <div className="mb-3 flex items-center gap-3 bg-chat-input rounded-xl px-3 py-2 border border-chat-border">
          {preview.type === "image" ? (
            <img src={preview.url} alt="preview" className="w-14 h-14 rounded-lg object-cover" />
          ) : (
            <div className="w-14 h-14 rounded-lg bg-gray-700 flex items-center justify-center">
              <FileText size={24} className="text-gray-400" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-white text-sm truncate">{preview.file.name}</p>
            <p className="text-gray-400 text-xs">
              {(preview.file.size / 1024).toFixed(1)} KB · {preview.type}
            </p>
          </div>
          <button
            onClick={() => { setPreview(null); URL.revokeObjectURL(preview.url); }}
            className="p-1 text-gray-400 hover:text-red-400 transition-colors"
          >
            <X size={18} />
          </button>
        </div>
      )}

      <div className="flex items-end gap-2">
        {/* Emoji button (placeholder) */}
        <button className="p-2 text-gray-400 hover:text-white transition-colors flex-shrink-0">
          <Smile size={22} />
        </button>

        {/* Attachment menu */}
        <div className="relative flex-shrink-0">
          <button
            onClick={() => setShowAttachMenu((p) => !p)}
            className="p-2 text-gray-400 hover:text-white transition-colors"
          >
            <Paperclip size={22} />
          </button>

          {showAttachMenu && (
            <div className="absolute bottom-12 left-0 bg-chat-input border border-chat-border rounded-xl shadow-2xl py-2 w-44 fade-in">
              <button
                onClick={() => imageRef.current?.click()}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-200 hover:bg-chat-sidebarHover transition-colors"
              >
                <div className="w-8 h-8 bg-purple-500/20 rounded-full flex items-center justify-center">
                  <Image size={16} className="text-purple-400" />
                </div>
                Photo
              </button>
              <button
                onClick={() => fileRef.current?.click()}
                className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-200 hover:bg-chat-sidebarHover transition-colors"
              >
                <div className="w-8 h-8 bg-blue-500/20 rounded-full flex items-center justify-center">
                  <FileText size={16} className="text-blue-400" />
                </div>
                Document
              </button>
            </div>
          )}

          {/* Hidden file inputs */}
          <input
            ref={imageRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={(e) => handleFileChange(e, "image")}
          />
          <input
            ref={fileRef}
            type="file"
            accept=".pdf,.doc,.docx,.txt,.zip"
            className="hidden"
            onChange={(e) => handleFileChange(e, "file")}
          />
        </div>

        {/* Text input */}
        <div className="flex-1 bg-chat-input rounded-xl px-4 py-2.5 min-h-[44px] flex items-center">
          <textarea
            ref={inputRef}
            value={text}
            onChange={(e) => handleTyping(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Type a message"
            rows={1}
            className="w-full bg-transparent text-white text-sm placeholder-gray-500 resize-none focus:outline-none leading-relaxed max-h-32 overflow-y-auto"
            style={{ scrollbarWidth: "none" }}
            disabled={uploading}
          />
        </div>

        {/* Send / Mic button */}
        <button
          onClick={text.trim() || preview ? handleSend : undefined}
          disabled={uploading}
          className={`w-11 h-11 rounded-full flex items-center justify-center flex-shrink-0 transition-all ${
            text.trim() || preview
              ? "bg-primary hover:bg-primary-dark text-white shadow-lg scale-100"
              : "bg-chat-input text-gray-400 hover:text-white"
          } ${uploading ? "opacity-50 cursor-not-allowed" : ""}`}
        >
          {uploading ? (
            <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
          ) : text.trim() || preview ? (
            <Send size={18} />
          ) : (
            <Mic size={20} />
          )}
        </button>
      </div>
    </div>
  );
}
