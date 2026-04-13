// ============================================================
// models/Message.js - Message schema
// ============================================================
const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    // Message type: text | image | file | audio
    type: {
      type: String,
      enum: ["text", "image", "file", "audio"],
      default: "text",
    },
    // Text content (for type=text)
    content: {
      type: String,
      trim: true,
    },
    // Media content (for type=image|file|audio)
    media: {
      url: String,        // Cloudinary URL
      publicId: String,   // Cloudinary public_id (for deletion)
      fileName: String,   // Original file name
      fileSize: Number,   // In bytes
      mimeType: String,
    },
    // Read/delivery status per user: { userId: "sent"|"delivered"|"read" }
    status: {
      type: Map,
      of: { type: String, enum: ["sent", "delivered", "read"] },
      default: {},
    },
    // Reply to another message
    replyTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Message",
      default: null,
    },
    // Soft delete
    isDeleted: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

// ── Indexes ───────────────────────────────────────────────────
messageSchema.index({ conversation: 1, createdAt: -1 });
messageSchema.index({ sender: 1 });

module.exports = mongoose.model("Message", messageSchema);
