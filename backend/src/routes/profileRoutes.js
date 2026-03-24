const express = require("express");
const {
  createOrUpdateProfile,
  getProfileById,
  getProfiles,
  updateProfile,
} = require("../controllers/profileController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.get("/", getProfiles);
router.get("/:id", getProfileById);
router.post("/", protect, createOrUpdateProfile);
router.put("/", protect, updateProfile);

module.exports = router;
