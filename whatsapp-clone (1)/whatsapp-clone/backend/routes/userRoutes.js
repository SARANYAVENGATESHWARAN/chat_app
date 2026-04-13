// routes/userRoutes.js
const express = require("express");
const router = express.Router();
const { searchUsers, getUserById } = require("../controllers/userController");
const { protect } = require("../middleware/authMiddleware");

router.use(protect); // All user routes require auth

router.get("/search", searchUsers);
router.get("/:id", getUserById);

module.exports = router;
