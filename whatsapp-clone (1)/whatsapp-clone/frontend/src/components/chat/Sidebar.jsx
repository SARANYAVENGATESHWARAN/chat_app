// src/components/chat/Sidebar.jsx
import { useState, useRef, useEffect } from "react";
import { useChat } from "../../context/ChatContext";
import { useAuth } from "../../context/AuthContext";
import api from "../../services/api";
import Avatar from "../common/Avatar";
import { formatDistanceToNow } from "date-fns";
import {
  MessageCircle, Search, MoreVertical, Plus, X,
  LogOut, User, Settings
} from "lucide-react";
import toast from "react-hot-toast";

export default function Sidebar({ onSelectConversation }) {
  const { user, logout } = useAuth();
  const { conversations, activeConversation, selectConversation } = useChat();
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [searching, setSearching] = useState(false);
  const [showMenu, setShowMenu] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const menuRef = useRef(null);
  const searchTimeout = useRef(null);

  // Close menu on outside click
  useEffect(() => {
    const handler = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) setShowMenu(false);
    };
    document.addEventListener("mousedown", handler);
    return () => document.removeEventListener("mousedown", handler);
  }, []);

  // Debounced user search
  const handleSearch = (query) => {
    setSearchQuery(query);
    clearTimeout(searchTimeout.current);
    if (!query.trim()) { setSearchResults([]); setSearching(false); return; }
    setSearching(true);
    searchTimeout.current = setTimeout(async () => {
      try {
        const { data } = await api.get(`/users/search?q=${encodeURIComponent(query)}`);
        setSearchResults(data.users);
      } catch (err) {
        console.error(err);
      } finally {
        setSearching(false);
      }
    }, 400);
  };

  const handleSelectUser = async (userId) => {
    const { openConversationWithUser } = useChat();
    // We call this from parent - pass through prop instead
    setSearchQuery("");
    setSearchResults([]);
  };

  const { openConversationWithUser } = useChat();

  const handleUserClick = async (userId) => {
    try {
      await openConversationWithUser(userId);
      setSearchQuery("");
      setSearchResults([]);
      onSelectConversation?.();
    } catch (err) {
      toast.error("Could not open conversation");
    }
  };

  const handleConversationClick = (conv) => {
    selectConversation(conv);
    onSelectConversation?.();
  };

  // Get the "other" participant in a 1-on-1 chat
  const getOtherParticipant = (conv) => {
    return conv.participants?.find((p) => p._id !== user._id);
  };

  // Format last message preview
  const getLastMessagePreview = (conv) => {
    const msg = conv.lastMessage;
    if (!msg) return "No messages yet";
    if (msg.isDeleted) return "🚫 Message deleted";
    if (msg.type === "image") return "📷 Photo";
    if (msg.type === "file") return "📎 File";
    const prefix = msg.sender?._id === user._id ? "You: " : "";
    return prefix + (msg.content?.slice(0, 40) || "");
  };

  const getUnreadCount = (conv) => {
    return conv.unreadCounts?.[user._id] || 0;
  };

  return (
    <div className="flex flex-col h-full bg-chat-sidebar">
      {/* ── Header ──────────────────────────────────────────── */}
      <div className="flex items-center justify-between px-4 py-3 bg-chat-header">
        <button onClick={() => setShowProfile(!showProfile)} className="flex items-center gap-2">
          <Avatar
            src={user?.avatar}
            name={user?.username}
            size="sm"
            isOnline={true}
          />
        </button>

        <div className="flex items-center gap-1">
          <button className="p-2 text-gray-400 hover:text-white hover:bg-chat-sidebarHover rounded-full transition-colors">
            <MessageCircle size={20} />
          </button>

          {/* More menu */}
          <div className="relative" ref={menuRef}>
            <button
              onClick={() => setShowMenu((p) => !p)}
              className="p-2 text-gray-400 hover:text-white hover:bg-chat-sidebarHover rounded-full transition-colors"
            >
              <MoreVertical size={20} />
            </button>
            {showMenu && (
              <div className="absolute right-0 top-10 bg-chat-input border border-chat-border rounded-lg shadow-2xl z-50 w-44 py-1 fade-in">
                <button
                  onClick={() => { setShowProfile(true); setShowMenu(false); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-gray-200 hover:bg-chat-sidebarHover transition-colors"
                >
                  <User size={16} /> Profile
                </button>
                <button
                  onClick={() => { logout(); }}
                  className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-400 hover:bg-chat-sidebarHover transition-colors"
                >
                  <LogOut size={16} /> Log out
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* ── Profile panel ────────────────────────────────────── */}
      {showProfile && (
        <ProfilePanel user={user} onClose={() => setShowProfile(false)} />
      )}

      {/* ── Search bar ──────────────────────────────────────── */}
      <div className="px-3 py-2 bg-chat-sidebar">
        <div className="flex items-center bg-chat-input rounded-lg px-3 gap-2">
          <Search size={16} className="text-gray-400 flex-shrink-0" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            placeholder="Search or start new chat"
            className="flex-1 bg-transparent text-sm text-white placeholder-gray-500 py-2 focus:outline-none"
          />
          {searchQuery && (
            <button onClick={() => { setSearchQuery(""); setSearchResults([]); }}>
              <X size={16} className="text-gray-400 hover:text-white" />
            </button>
          )}
        </div>
      </div>

      {/* ── Search Results ────────────────────────────────────── */}
      {searchQuery && (
        <div className="flex-1 overflow-y-auto">
          {searching ? (
            <div className="px-4 py-6 text-center text-gray-500 text-sm">Searching...</div>
          ) : searchResults.length === 0 ? (
            <div className="px-4 py-6 text-center text-gray-500 text-sm">No users found</div>
          ) : (
            <>
              <div className="px-4 py-2 text-xs text-gray-500 uppercase tracking-wider">Users</div>
              {searchResults.map((u) => (
                <button
                  key={u._id}
                  onClick={() => handleUserClick(u._id)}
                  className="w-full flex items-center gap-3 px-4 py-3 hover:bg-chat-sidebarHover transition-colors"
                >
                  <Avatar src={u.avatar} name={u.username} size="md" isOnline={u.isOnline} />
                  <div className="flex-1 text-left min-w-0">
                    <p className="text-white text-sm font-medium truncate">{u.username}</p>
                    <p className="text-gray-400 text-xs truncate">{u.about}</p>
                  </div>
                </button>
              ))}
            </>
          )}
        </div>
      )}

      {/* ── Conversation List ────────────────────────────────── */}
      {!searchQuery && (
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full text-center px-6 py-12">
              <MessageCircle size={48} className="text-gray-600 mb-4" />
              <p className="text-gray-400 text-sm">No conversations yet</p>
              <p className="text-gray-600 text-xs mt-1">Search for users to start chatting</p>
            </div>
          ) : (
            conversations.map((conv) => {
              const other = getOtherParticipant(conv);
              const unread = getUnreadCount(conv);
              const isActive = activeConversation?._id === conv._id;

              return (
                <button
                  key={conv._id}
                  onClick={() => handleConversationClick(conv)}
                  className={`w-full flex items-center gap-3 px-4 py-3 border-b border-chat-border transition-colors ${
                    isActive ? "bg-chat-sidebarHover" : "hover:bg-chat-sidebarHover"
                  }`}
                >
                  <Avatar
                    src={other?.avatar}
                    name={other?.username}
                    size="md"
                    isOnline={other?.isOnline}
                  />
                  <div className="flex-1 min-w-0 text-left">
                    <div className="flex justify-between items-baseline">
                      <p className="text-white text-sm font-medium truncate">{other?.username}</p>
                      <span className={`text-xs flex-shrink-0 ml-2 ${unread > 0 ? "text-primary" : "text-gray-500"}`}>
                        {conv.updatedAt
                          ? formatDistanceToNow(new Date(conv.updatedAt), { addSuffix: false })
                              .replace("about ", "")
                              .replace(" minutes", "m")
                              .replace(" hours", "h")
                              .replace(" days", "d")
                          : ""}
                      </span>
                    </div>
                    <div className="flex justify-between items-center mt-0.5">
                      <p className="text-gray-400 text-xs truncate pr-2">
                        {getLastMessagePreview(conv)}
                      </p>
                      {unread > 0 && (
                        <span className="bg-primary text-white text-xs rounded-full w-5 h-5 flex items-center justify-center flex-shrink-0 font-medium">
                          {unread > 9 ? "9+" : unread}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })
          )}
        </div>
      )}
    </div>
  );
}

// ── Profile Panel ─────────────────────────────────────────────
function ProfilePanel({ user, onClose }) {
  const { updateUser } = useAuth();
  const [about, setAbout] = useState(user?.about || "");
  const [saving, setSaving] = useState(false);
  const fileRef = useRef(null);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const formData = new FormData();
    formData.append("avatar", file);
    try {
      const { data } = await api.post("/upload/avatar", formData, {
        headers: { "Content-Type": "multipart/form-data" },
      });
      updateUser({ avatar: data.avatarUrl });
      toast.success("Avatar updated!");
    } catch {
      toast.error("Failed to update avatar");
    }
  };

  const handleSaveAbout = async () => {
    setSaving(true);
    try {
      await api.put("/auth/update-profile", { about });
      updateUser({ about });
      toast.success("Profile updated!");
    } catch {
      toast.error("Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="absolute inset-0 z-40 bg-chat-sidebar flex flex-col fade-in">
      <div className="flex items-center gap-4 px-4 py-4 bg-primary">
        <button onClick={onClose} className="text-white">
          <X size={20} />
        </button>
        <h2 className="text-white font-medium">Profile</h2>
      </div>

      <div className="flex flex-col items-center py-8 px-4 gap-6">
        <div className="relative">
          <Avatar src={user?.avatar} name={user?.username} size="xl" />
          <button
            onClick={() => fileRef.current?.click()}
            className="absolute inset-0 flex items-center justify-center bg-black/50 rounded-full opacity-0 hover:opacity-100 transition-opacity"
          >
            <span className="text-white text-xs font-medium text-center leading-tight">Change<br/>Photo</span>
          </button>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleAvatarChange} />
        </div>

        <div className="w-full space-y-4">
          <div>
            <label className="text-xs text-primary uppercase tracking-wider">Name</label>
            <p className="text-white text-lg mt-1">{user?.username}</p>
          </div>
          <div>
            <label className="text-xs text-primary uppercase tracking-wider">Email</label>
            <p className="text-gray-300 text-sm mt-1">{user?.email}</p>
          </div>
          <div>
            <label className="text-xs text-primary uppercase tracking-wider">About</label>
            <input
              value={about}
              onChange={(e) => setAbout(e.target.value)}
              maxLength={150}
              className="w-full bg-transparent border-b border-gray-600 focus:border-primary text-white py-1 mt-1 focus:outline-none text-sm"
            />
          </div>
          <button
            onClick={handleSaveAbout}
            disabled={saving}
            className="w-full bg-primary text-white py-2 rounded-lg text-sm font-medium hover:bg-primary-dark transition-colors disabled:opacity-60"
          >
            {saving ? "Saving..." : "Save Changes"}
          </button>
        </div>
      </div>
    </div>
  );
}
