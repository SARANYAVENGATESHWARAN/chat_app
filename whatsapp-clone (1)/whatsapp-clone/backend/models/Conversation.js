// ============================================================
// models/Conversation.js - Conversation (chat room) schema
// ============================================================
const mongoose = require("mongoose");

const conversationSchema = new mongoose.Schema(
  {
    // Participants (exactly 2 for DMs, more for groups)
    participants: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true,
      },
    ],
    // Group chat support
    isGroup: {
      type: Boolean,
      default: false,
    },
    groupName: {
      type: String,
      trim: true,
    },
    groupAvatar: {
      type: String,
      default: "",
    },
    groupAdmin: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    // Last message for preview in chat list
    lastMessage: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
    },
    // Unread count per user: { userId: count }
    unreadCounts: {
      type: Map,
      of: Number,
      default: {},
    },
  },
  {
    timestamps: true,
  }
);

// ── Index for quick participant lookups ───────────────────────
conversationSchema.index({ participants: 1 });
conversationSchema.index({ updatedAt: -1 }); // For sorted chat list

module.exports = mongoose.model("Conversation", conversationSchema);
