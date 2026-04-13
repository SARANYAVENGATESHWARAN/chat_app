// ============================================================
// controllers/userController.js - User search & profile ops
// ============================================================
const User = require("../models/User");

// ── @GET /api/users/search?q=username ───────────────────────
const searchUsers = async (req, res, next) => {
  try {
    const { q } = req.query;

    if (!q || q.trim().length < 1) {
      return res.status(400).json({ success: false, message: "Search query required." });
    }

    // Search by username or email, exclude the current user
    const users = await User.find({
      $and: [
        { _id: { $ne: req.user._id } },
        {
          $or: [
            { username: { $regex: q, $options: "i" } },
            { email: { $regex: q, $options: "i" } },
          ],
        },
      ],
    })
      .select("username email avatar about isOnline lastSeen")
      .limit(20);

    res.status(200).json({ success: true, users });
  } catch (error) {
    next(error);
  }
};

// ── @GET /api/users/:id ──────────────────────────────────────
const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select(
      "username email avatar about isOnline lastSeen"
    );

    if (!user) {
      return res.status(404).json({ success: false, message: "User not found." });
    }

    res.status(200).json({ success: true, user });
  } catch (error) {
    next(error);
  }
};

module.exports = { searchUsers, getUserById };
