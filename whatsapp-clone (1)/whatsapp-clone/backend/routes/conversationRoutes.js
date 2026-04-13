// routes/conversationRoutes.js
const express = require("express");
const router = express.Router();
const {
  createOrGetConversation,
  getMyConversations,
  getConversationById,
} = require("../controllers/conversationController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.post("/", createOrGetConversation);
router.get("/", getMyConversations);
router.get("/:id", getConversationById);

module.exports = router;
