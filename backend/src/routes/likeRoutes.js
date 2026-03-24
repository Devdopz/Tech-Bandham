const express = require("express");
const { getMyLikes, likeUser } = require("../controllers/likeController");
const { protect } = require("../middleware/auth");

const router = express.Router();

router.post("/", protect, likeUser);
router.get("/mine", protect, getMyLikes);

module.exports = router;
