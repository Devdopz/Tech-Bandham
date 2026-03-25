import type { Request, Response } from "express";

import Like from "../models/Like";
import Profile from "../models/Profile";
import User from "../models/User";
import asyncHandler from "../utils/asyncHandler";
import { isValidObjectId } from "../utils/validators";

interface LikeBody {
  likedUserId?: unknown;
}

export const likeUser = asyncHandler(
  async (req: Request<Record<string, never>, unknown, LikeBody>, res: Response) => {
    const likedUserId = String(req.body.likedUserId ?? "");
    const currentUserId = req.user!.id;

    if (!likedUserId || !isValidObjectId(likedUserId)) {
      return res.status(400).json({ message: "A valid likedUserId is required" });
    }

    if (likedUserId === currentUserId) {
      return res.status(400).json({ message: "You cannot like your own profile" });
    }

    const targetUser = await User.findById(likedUserId).select("_id");
    if (!targetUser) {
      return res.status(404).json({ message: "The selected user does not exist" });
    }

    try {
      const like = await Like.create({
        likedUserId,
        userId: currentUserId,
      });

      const isMatch = Boolean(
        await Like.findOne({
          likedUserId: currentUserId,
          userId: likedUserId,
        }).select("_id")
      );

      res.status(201).json({
        isMatch,
        like,
        message: isMatch ? "Mutual like detected" : "Profile liked successfully",
      });
    } catch (error) {
      const duplicateLikeError =
        typeof error === "object" &&
        error !== null &&
        "code" in error &&
        error.code === 11000;

      if (duplicateLikeError) {
        return res.status(409).json({ message: "You have already liked this user" });
      }

      throw error;
    }
  }
);

export const getMyLikes = asyncHandler(async (req: Request, res: Response) => {
  const currentUserId = req.user!.id;
  const likes = await Like.find({ userId: currentUserId }).sort({ createdAt: -1 });
  const likedUserIds = likes.map((like) => like.likedUserId.toString());

  const profiles = await Profile.find({ userId: { $in: likedUserIds } });
  const mutualLikes = await Like.find({
    likedUserId: currentUserId,
    userId: { $in: likedUserIds },
  });

  const profileByUserId = new Map(
    profiles.map((profile) => [
      profile.userId.toString(),
      {
        ...profile.toObject(),
        userId: profile.userId.toString(),
      },
    ])
  );
  const matchedUserIds = new Set(mutualLikes.map((like) => like.userId.toString()));

  res.status(200).json({
    likedUserIds,
    likes: likes.map((like) => ({
      ...like.toObject(),
      isMatch: matchedUserIds.has(like.likedUserId.toString()),
      likedUserId: like.likedUserId.toString(),
      profile: profileByUserId.get(like.likedUserId.toString()) ?? null,
      userId: like.userId.toString(),
    })),
  });
});
