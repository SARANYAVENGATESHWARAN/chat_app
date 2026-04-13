// ============================================================
// controllers/uploadController.js - Media upload via Cloudinary
// ============================================================
const Message = require("../models/Message");
const Conversation = require("../models/Conversation");
const { getIO, getSocketIdByUser } = require("../socket/socketManager");

// ── @POST /api/upload/image ──────────────────────────────────
const uploadImage = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No image uploaded." });
    }

    const { conversationId, replyTo } = req.body;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    const statusMap = {};
    conversation.participants.forEach((p) => {
      if (p.toString() !== req.user._id.toString()) {
        statusMap[p.toString()] = "sent";
      }
    });

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      type: "image",
      media: {
        url: req.file.path,
        publicId: req.file.filename,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
      },
      status: statusMap,
      replyTo: replyTo || null,
    });

    await message.populate("sender", "username avatar");

    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      updatedAt: new Date(),
    });

    // Broadcast via Socket.io
    const io = getIO();
    conversation.participants.forEach((participantId) => {
      const socketId = getSocketIdByUser(participantId.toString());
      if (socketId) {
        io.to(socketId).emit("newMessage", { message, conversationId });
      }
    });

    res.status(201).json({ success: true, message });
  } catch (error) {
    next(error);
  }
};

// ── @POST /api/upload/file ───────────────────────────────────
const uploadFile = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No file uploaded." });
    }

    const { conversationId } = req.body;

    const conversation = await Conversation.findOne({
      _id: conversationId,
      participants: req.user._id,
    });

    if (!conversation) {
      return res.status(403).json({ success: false, message: "Access denied." });
    }

    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      type: "file",
      media: {
        url: req.file.path,
        publicId: req.file.filename,
        fileName: req.file.originalname,
        fileSize: req.file.size,
        mimeType: req.file.mimetype,
      },
      status: {},
    });

    await message.populate("sender", "username avatar");

    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
      updatedAt: new Date(),
    });

    const io = getIO();
    conversation.participants.forEach((participantId) => {
      const socketId = getSocketIdByUser(participantId.toString());
      if (socketId) io.to(socketId).emit("newMessage", { message, conversationId });
    });

    res.status(201).json({ success: true, message });
  } catch (error) {
    next(error);
  }
};

// ── @POST /api/upload/avatar ─────────────────────────────────
const uploadAvatar = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: "No avatar uploaded." });
    }

    const User = require("../models/User");
    const user = await User.findByIdAndUpdate(
      req.user._id,
      { avatar: req.file.path },
      { new: true }
    ).select("-password");

    res.status(200).json({ success: true, user, avatarUrl: req.file.path });
  } catch (error) {
    next(error);
  }
};

module.exports = { uploadImage, uploadFile, uploadAvatar };
