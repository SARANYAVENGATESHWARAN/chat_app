// ============================================================
// controllers/conversationController.js
// ============================================================
const Conversation = require("../models/Conversation");
const Message = require("../models/Message");

// ── @POST /api/conversations ─────────────────────────────────
// Create or fetch a 1-on-1 conversation
const createOrGetConversation = async (req, res, next) => {
  try {
    const { participantId } = req.body;
    const currentUserId = req.user._id;

    if (!participantId) {
      return res.status(400).json({ success: false, message: "participantId is required." });
    }

    if (participantId === currentUserId.toString()) {
      return res.status(400).json({ success: false, message: "Cannot chat with yourself." });
    }

    // Check if a DM conversation already exists
    let conversation = await Conversation.findOne({
      isGroup: false,
      participants: { $all: [currentUserId, participantId], $size: 2 },
    })
      .populate("participants", "username avatar isOnline lastSeen")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username" },
      });

    if (!conversation) {
      // Create new conversation
      conversation = await Conversation.create({
        participants: [currentUserId, participantId],
        isGroup: false,
      });

      conversation = await conversation.populate(
        "participants",
        "username avatar isOnline lastSeen"
      );
    }

    res.status(200).json({ success: true, conversation });
  } catch (error) {
    next(error);
  }
};

// ── @GET /api/conversations ──────────────────────────────────
// Get all conversations for the current user (sorted by latest)
const getMyConversations = async (req, res, next) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .sort({ updatedAt: -1 })
      .populate("participants", "username avatar isOnline lastSeen about")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username" },
      });

    res.status(200).json({ success: true, conversations });
  } catch (error) {
    next(error);
  }
};

// ── @GET /api/conversations/:id ──────────────────────────────
const getConversationById = async (req, res, next) => {
  try {
    const conversation = await Conversation.findOne({
      _id: req.params.id,
      participants: req.user._id,
    })
      .populate("participants", "username avatar isOnline lastSeen about")
      .populate({
        path: "lastMessage",
        populate: { path: "sender", select: "username" },
      });

    if (!conversation) {
      return res.status(404).json({ success: false, message: "Conversation not found." });
    }

    // Reset unread count for this user
    await Conversation.findByIdAndUpdate(req.params.id, {
      $set: { [`unreadCounts.${req.user._id}`]: 0 },
    });

    res.status(200).json({ success: true, conversation });
  } catch (error) {
    next(error);
  }
};

module.exports = { createOrGetConversation, getMyConversations, getConversationById };
