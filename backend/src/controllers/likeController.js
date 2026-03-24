const Like = require("../models/Like");
const Profile = require("../models/Profile");
const User = require("../models/User");
const asyncHandler = require("../utils/asyncHandler");
const { isValidObjectId } = require("../utils/validators");

const likeUser = asyncHandler(async (req, res) => {
  const likedUserId = String(req.body.likedUserId || "");

  if (!likedUserId || !isValidObjectId(likedUserId)) {
    return res.status(400).json({ message: "A valid likedUserId is required" });
  }

  if (likedUserId === req.user.id) {
    return res.status(400).json({ message: "You cannot like your own profile" });
  }

  const targetUser = await User.findById(likedUserId).select("_id");
  if (!targetUser) {
    return res.status(404).json({ message: "The selected user does not exist" });
  }

  try {
    const like = await Like.create({
      userId: req.user.id,
      likedUserId,
    });

    const isMatch = Boolean(
      await Like.findOne({
        userId: likedUserId,
        likedUserId: req.user.id,
      }).select("_id")
    );

    res.status(201).json({
      message: isMatch ? "Mutual like detected" : "Profile liked successfully",
      isMatch,
      like,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: "You have already liked this user" });
    }

    throw error;
  }
});

const getMyLikes = asyncHandler(async (req, res) => {
  const likes = await Like.find({ userId: req.user.id }).sort({ createdAt: -1 }).lean();
  const likedUserIds = likes.map((like) => like.likedUserId.toString());

  const profiles = await Profile.find({ userId: { $in: likedUserIds } }).lean();
  const mutualLikes = await Like.find({
    userId: { $in: likedUserIds },
    likedUserId: req.user.id,
  }).lean();

  const profileByUserId = new Map(
    profiles.map((profile) => [profile.userId.toString(), { ...profile, userId: profile.userId.toString() }])
  );
  const matchedUserIds = new Set(mutualLikes.map((like) => like.userId.toString()));

  res.status(200).json({
    likedUserIds,
    likes: likes.map((like) => ({
      ...like,
      userId: like.userId.toString(),
      likedUserId: like.likedUserId.toString(),
      profile: profileByUserId.get(like.likedUserId.toString()) || null,
      isMatch: matchedUserIds.has(like.likedUserId.toString()),
    })),
  });
});

module.exports = {
  getMyLikes,
  likeUser,
};
