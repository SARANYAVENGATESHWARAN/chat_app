// src/components/common/Avatar.jsx
const SIZE_MAP = {
  xs: "w-7 h-7 text-xs",
  sm: "w-9 h-9 text-sm",
  md: "w-11 h-11 text-sm",
  lg: "w-14 h-14 text-base",
  xl: "w-24 h-24 text-2xl",
};

const ONLINE_DOT_MAP = {
  xs: "w-2 h-2 border",
  sm: "w-2.5 h-2.5 border",
  md: "w-3 h-3 border-2",
  lg: "w-3.5 h-3.5 border-2",
  xl: "w-4 h-4 border-2",
};

// Generate a color from a name string
const nameToColor = (name = "") => {
  const colors = [
    "#f97316","#ef4444","#8b5cf6","#06b6d4",
    "#10b981","#f59e0b","#ec4899","#6366f1",
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) hash = name.charCodeAt(i) + ((hash << 5) - hash);
  return colors[Math.abs(hash) % colors.length];
};

export default function Avatar({ src, name = "", size = "md", isOnline }) {
  const sizeClass = SIZE_MAP[size] || SIZE_MAP.md;
  const dotClass = ONLINE_DOT_MAP[size] || ONLINE_DOT_MAP.md;
  const initial = name?.charAt(0)?.toUpperCase() || "?";
  const bgColor = nameToColor(name);

  return (
    <div className={`relative flex-shrink-0 ${sizeClass}`}>
      {src ? (
        <img
          src={src}
          alt={name}
          className={`${sizeClass} rounded-full object-cover bg-gray-600`}
          onError={(e) => { e.target.onerror = null; e.target.src = ""; }}
        />
      ) : (
        <div
          className={`${sizeClass} rounded-full flex items-center justify-center font-semibold text-white`}
          style={{ backgroundColor: bgColor }}
        >
          {initial}
        </div>
      )}

      {/* Online indicator */}
      {isOnline !== undefined && (
        <span
          className={`absolute bottom-0 right-0 ${dotClass} rounded-full border-chat-sidebar ${
            isOnline ? "bg-primary" : "bg-gray-500"
          }`}
        />
      )}
    </div>
  );
}
