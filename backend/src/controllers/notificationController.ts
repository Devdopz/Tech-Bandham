import type { Request, Response } from "express";

import Notification from "../models/Notification";
import Profile from "../models/Profile";
import asyncHandler from "../utils/asyncHandler";
import { isValidObjectId } from "../utils/validators";

export const getMyNotifications = asyncHandler(async (req: Request, res: Response) => {
  const currentUserId = req.user!.id;
  const notifications = await Notification.find({ userId: currentUserId })
    .sort({ createdAt: -1 })
    .limit(60);
  const unreadCount = await Notification.countDocuments({ userId: currentUserId, readAt: null });

  const actorUserIds = Array.from(
    new Set(notifications.map((notification) => notification.actorUserId.toString()))
  );
  const profiles = await Profile.find({ userId: { $in: actorUserIds } });
  const profileByUserId = new Map(
    profiles.map((profile) => [
      profile.userId.toString(),
      {
        ...profile.toObject(),
        userId: profile.userId.toString(),
      },
    ])
  );

  res.status(200).json({
    notifications: notifications.map((notification) => ({
      ...notification.toObject(),
      actorUserId: notification.actorUserId.toString(),
      conversationId: notification.conversationId?.toString() ?? null,
      createdAt: new Date(notification.createdAt).toISOString(),
      interestId: notification.interestId?.toString() ?? null,
      profile: profileByUserId.get(notification.actorUserId.toString()) ?? null,
      readAt: notification.readAt ? new Date(notification.readAt).toISOString() : null,
      userId: notification.userId.toString(),
    })),
    unreadCount,
  });
});

export const markNotificationRead = asyncHandler(
  async (req: Request<{ id: string }>, res: Response) => {
    const currentUserId = req.user!.id;
    const notificationId = String(req.params.id ?? "").trim();

    if (!isValidObjectId(notificationId)) {
      return res.status(400).json({ message: "A valid notification id is required" });
    }

    const notification = await Notification.findOne({
      _id: notificationId,
      userId: currentUserId,
    });

    if (!notification) {
      return res.status(404).json({ message: "Notification not found" });
    }

    notification.readAt = notification.readAt ?? new Date();
    await notification.save();

    res.status(200).json({ message: "Notification marked as read" });
  }
);

export const markAllNotificationsRead = asyncHandler(async (req: Request, res: Response) => {
  const currentUserId = req.user!.id;

  await Notification.updateMany(
    {
      readAt: null,
      userId: currentUserId,
    },
    {
      $set: { readAt: new Date() },
    }
  );

  res.status(200).json({ message: "All notifications marked as read" });
});
