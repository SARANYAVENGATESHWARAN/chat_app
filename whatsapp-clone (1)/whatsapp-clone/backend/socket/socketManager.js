// ============================================================
// socket/socketManager.js - Socket.io real-time event handler
// ============================================================
const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/User");

let io; // Singleton Socket.io instance

// Map of userId -> socketId for targeted emissions
const userSocketMap = new Map();

// ── Initialize Socket.io ─────────────────────────────────────
const initSocket = (server) => {
  io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || "http://localhost:5173",
      methods: ["GET", "POST"],
      credentials: true,
    },
    pingTimeout: 60000,
  });

  // ── Auth middleware for Socket.io ──────────────────────────
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error("Authentication error: No token"));

      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      if (!user) return next(new Error("Authentication error: User not found"));

      socket.user = user; // Attach user to socket
      next();
    } catch (err) {
      next(new Error("Authentication error: " + err.message));
    }
  });

  // ── Connection handler ─────────────────────────────────────
  io.on("connection", async (socket) => {
    const userId = socket.user._id.toString();
    console.log(`⚡ Socket connected: ${socket.user.username} [${socket.id}]`);

    // Register socket → user mapping
    userSocketMap.set(userId, socket.id);

    // Mark user online in DB
    await User.findByIdAndUpdate(userId, { isOnline: true, socketId: socket.id });

    // Broadcast online status to all connected clients
    socket.broadcast.emit("userOnline", { userId });

    // ── Join conversation rooms ──────────────────────────────
    socket.on("joinConversation", (conversationId) => {
      socket.join(conversationId);
      console.log(`📩 ${socket.user.username} joined room: ${conversationId}`);
    });

    socket.on("leaveConversation", (conversationId) => {
      socket.leave(conversationId);
    });

    // ── Typing indicators ────────────────────────────────────
    socket.on("typing", ({ conversationId }) => {
      socket.to(conversationId).emit("typing", {
        conversationId,
        userId,
        username: socket.user.username,
      });
    });

    socket.on("stopTyping", ({ conversationId }) => {
      socket.to(conversationId).emit("stopTyping", { conversationId, userId });
    });

    // ── Send message via socket (real-time path) ─────────────
    // Note: Messages can also be sent via REST API (POST /api/messages)
    // Socket path is for instant delivery without HTTP overhead
    socket.on("sendMessage", async (data) => {
      try {
        const Message = require("../models/Message");
        const Conversation = require("../models/Conversation");
        const { conversationId, content, type, replyTo } = data;

        const conversation = await Conversation.findOne({
          _id: conversationId,
          participants: userId,
        });

        if (!conversation) {
          return socket.emit("error", { message: "Conversation not found" });
        }

        const statusMap = {};
        conversation.participants.forEach((p) => {
          if (p.toString() !== userId) statusMap[p.toString()] = "sent";
        });

        const message = await Message.create({
          conversation: conversationId,
          sender: userId,
          type: type || "text",
          content,
          status: statusMap,
          replyTo: replyTo || null,
        });

        await message.populate("sender", "username avatar");

        await Conversation.findByIdAndUpdate(conversationId, {
          lastMessage: message._id,
          updatedAt: new Date(),
        });

        // Emit to all in conversation room (including sender)
        io.to(conversationId).emit("newMessage", { message, conversationId });

        // Mark as delivered for online recipients
        conversation.participants.forEach((participantId) => {
          const pId = participantId.toString();
          if (pId !== userId) {
            const recipientSocketId = userSocketMap.get(pId);
            if (recipientSocketId) {
              io.to(recipientSocketId).emit("messageDelivered", {
                messageId: message._id,
                conversationId,
              });
            }
          }
        });
      } catch (err) {
        console.error("Socket sendMessage error:", err);
        socket.emit("error", { message: "Failed to send message" });
      }
    });

    // ── Mark messages as read ────────────────────────────────
    socket.on("markRead", async ({ conversationId }) => {
      try {
        const Message = require("../models/Message");
        const Conversation = require("../models/Conversation");

        await Message.updateMany(
          {
            conversation: conversationId,
            sender: { $ne: userId },
            [`status.${userId}`]: { $ne: "read" },
          },
          { $set: { [`status.${userId}`]: "read" } }
        );

        await Conversation.findByIdAndUpdate(conversationId, {
          $set: { [`unreadCounts.${userId}`]: 0 },
        });

        // Notify other participants that messages were read
        socket.to(conversationId).emit("messagesRead", {
          conversationId,
          readBy: userId,
        });
      } catch (err) {
        console.error("markRead error:", err);
      }
    });

    // ── Disconnect ───────────────────────────────────────────
    socket.on("disconnect", async () => {
      console.log(`💤 Socket disconnected: ${socket.user.username}`);
      userSocketMap.delete(userId);

      const lastSeen = new Date();
      await User.findByIdAndUpdate(userId, {
        isOnline: false,
        lastSeen,
        socketId: null,
      });

      // Broadcast offline status
      socket.broadcast.emit("userOffline", { userId, lastSeen });
    });
  });

  console.log("🔌 Socket.io initialized");
  return io;
};

// ── Helpers for controllers ───────────────────────────────────
const getIO = () => {
  if (!io) throw new Error("Socket.io not initialized");
  return io;
};

const getSocketIdByUser = (userId) => userSocketMap.get(userId);

module.exports = { initSocket, getIO, getSocketIdByUser };
