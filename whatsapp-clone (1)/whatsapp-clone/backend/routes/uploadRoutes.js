// routes/uploadRoutes.js
const express = require("express");
const router = express.Router();
const { uploadImage, uploadFile, uploadAvatar } = require("../controllers/uploadController");
const { protect } = require("../middleware/authMiddleware");
const {
  uploadImage: imageUpload,
  uploadFile: fileUpload,
  uploadAvatar: avatarUpload,
} = require("../config/cloudinary");

router.use(protect);

// POST /api/upload/image  - upload chat image
router.post("/image", imageUpload.single("image"), uploadImage);

// POST /api/upload/file   - upload chat file/doc
router.post("/file", fileUpload.single("file"), uploadFile);

// POST /api/upload/avatar - upload user avatar
router.post("/avatar", avatarUpload.single("avatar"), uploadAvatar);

module.exports = router;
