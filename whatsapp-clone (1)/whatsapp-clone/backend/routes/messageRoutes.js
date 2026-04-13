// routes/messageRoutes.js
const express = require("express");
const router = express.Router();
const {
  getMessages,
  sendMessage,
  markAsRead,
  deleteMessage,
} = require("../controllers/messageController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect);

router.get("/:conversationId", getMessages);
router.post("/", sendMessage);
router.patch("/read", markAsRead);
router.delete("/:id", deleteMessage);

module.exports = router;
