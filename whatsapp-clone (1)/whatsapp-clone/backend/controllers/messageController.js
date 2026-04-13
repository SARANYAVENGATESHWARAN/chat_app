// ============================================================
// controllers/messageController.js
// ============================================================
const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const { getIO, getSocketIdByUser } = require("../socket/socketManager");

// ── @GET /api/messages/:conversationId ──────────────────────
// Get paginated messages for a conversation
const getMessages = async (req, res, next) => {
  try {
    const { conversationId } = req.params;
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 50;
    const skip = (page - 1) * limit;

    // Verify user is a participant
    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    const messages = await Message.find({ conversation: conversationId })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("sender", "username avatar")
      .populate({ path: "replyTo", populate: { path: "sender", select: "username" } });

    const total = await Message.countDocuments({ conversation: conversationId });

    res.status(200).json({
      success: true,
      messages: messages.reverse(), // Return in chronological order
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
        hasMore: skip + limit < total,
      },
    });
  } catch (error) {
    next(error);
  }
};

// ── @POST /api/messages ──────────────────────────────────────
// Send a text message (media messages go through socket or upload route)
const sendMessage = async (req, res, next) => {
  try {
    const { conversationId, content, type = "text", replyTo } = req.body;

    if (!conversationId || (!content && type === "text")) {
      return res.status(400).json({ success: false, message: "conversationId and content are required." });
    }

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    // Initial status: sent for all participants except sender
    const statusMap = {};
    conversation.participants.forEach((p) => {
      if (p.toString() !== req.user._id.toString()) {
        statusMap[p.toString()] = "sent";
      }
    });

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      type,
      content,
      status: statusMap,
      replyTo: replyTo || null,
    });

    await message.populate("sender", "username avatar");
    if (replyTo) await message.populate({ path: "replyTo", populate: { path: "sender", select: "username" } });

    // Update conversation's lastMessage + bump updatedAt
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      updatedAt: new Date(),
      // Increment unread counts for all participants except sender
      ...conversation.participants.reduce((acc, p) => {
        if (p.toString() !== req.user._id.toString()) {
          acc[`$inc`] = { ...(acc[`$inc`] || {}), [`unreadCounts.${p}`]: 1 };
        }
        return acc;
      }, {}),
    });

    // Emit via socket to all participants
    const io = getIO();
    conversation.participants.forEach((participantId) => {
      const socketId = getSocketIdByUser(participantId.toString());
      if (socketId) {
        io.to(socketId).emit("newMessage", { message, conversationId });
        // Mark as delivered if recipient is online
        if (participantId.toString() !== req.user._id.toString()) {
          io.to(socketId).emit("messageDelivered", {
            messageId: message._id,
            conversationId,
          });
        }
      }
    });

    res.status(201).json({ success: true, message });
  } catch (error) {
    next(error);
  }
};

// ── @PATCH /api/messages/:id/read ────────────────────────────
const markAsRead = async (req, res, next) => {
  try {
    const { conversationId } = req.body;
    const userId = req.user._id.toString();

    // Mark all unread messages in this conversation as read
    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: req.user._id },
        [`status.${userId}`]: { $ne: "read" },
      },
      { $set: { [`status.${userId}`]: "read" } }
    );

    // Reset unread count
    await Conversation.findByIdAndUpdate(conversationId, {
      $set: { [`unreadCounts.${userId}`]: 0 },
    });

    // Notify sender(s) via socket
    const io = getIO();
    const conversation = await Conversation.findById(conversationId);
    conversation.participants.forEach((p) => {
      if (p.toString() !== userId) {
        const socketId = getSocketIdByUser(p.toString());
        if (socketId) {
          io.to(socketId).emit("messagesRead", { conversationId, readBy: userId });
        }
      }
    });

    res.status(200).json({ success: true, message: "Messages marked as read." });
  } catch (error) {
    next(error);
  }
};

// ── @DELETE /api/messages/:id ────────────────────────────────
const deleteMessage = async (req, res, next) => {
  try {
    const message = await Message.findOne({ _id: req.params.id, sender: req.user._id });

    if (!message) {
      return res.status(404).json({ success: false, message: "Message not found or unauthorized." });
    }

    message.isDeleted = true;
    message.content = "This message was deleted.";
    message.media = undefined;
    await message.save();

    res.status(200).json({ success: true, message: "Message deleted." });
  } catch (error) {
    next(error);
  }
};

module.exports = { getMessages, sendMessage, markAsRead, deleteMessage };
