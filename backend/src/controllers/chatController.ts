import type { Request, Response } from "express";
import { Types } from "mongoose";

import Conversation, { type ConversationDocument } from "../models/Conversation";
import Like from "../models/Like";
import Message from "../models/Message";
import Notification from "../models/Notification";
import Profile from "../models/Profile";
import asyncHandler from "../utils/asyncHandler";
import { isValidObjectId } from "../utils/validators";

interface MessageBody {
  content?: unknown;
}

const getCounterpartUserId = (
  participantIds: Types.ObjectId[],
  currentUserId: string
): string | null => {
  const counterpart = participantIds.find((participantId) => participantId.toString() !== currentUserId);
  return counterpart ? counterpart.toString() : null;
};

const serializeConversation = (
  conversation: ConversationDocument,
  currentUserId: string,
  profileByUserId: Map<string, Record<string, unknown>>
) => {
  const counterpartUserId = getCounterpartUserId(conversation.participantIds, currentUserId);

  return {
    _id: conversation._id.toString(),
    counterpartUserId,
    createdAt: new Date(conversation.createdAt).toISOString(),
    interestId: conversation.interestId.toString(),
    lastMessageAt: conversation.lastMessageAt
      ? new Date(conversation.lastMessageAt).toISOString()
      : null,
    lastMessageText: conversation.lastMessageText,
    participantIds: conversation.participantIds.map((participantId) => participantId.toString()),
    profile: counterpartUserId ? profileByUserId.get(counterpartUserId) ?? null : null,
  };
};

export const getMyChats = asyncHandler(async (req: Request, res: Response) => {
  const currentUserId = req.user!.id;
  const currentUserObjectId = new Types.ObjectId(currentUserId);
  const conversations = await Conversation.find({ participantIds: currentUserId }).sort({
    createdAt: -1,
    lastMessageAt: -1,
  });

  const counterpartUserIds = conversations
    .map((conversation) => getCounterpartUserId(conversation.participantIds, currentUserId))
    .filter((counterpartUserId): counterpartUserId is string => Boolean(counterpartUserId));
  const profiles = await Profile.find({ userId: { $in: counterpartUserIds } });
  const profileByUserId = new Map(
    profiles.map((profile) => [
      profile.userId.toString(),
      {
        ...profile.toObject(),
        userId: profile.userId.toString(),
      },
    ])
  );

  const unreadCounts =
    conversations.length > 0
      ? await Message.aggregate<{ _id: Types.ObjectId; count: number }>([
          {
            $match: {
              conversationId: { $in: conversations.map((conversation) => conversation._id) },
              readAt: null,
              recipientUserId: currentUserObjectId,
            },
          },
          {
            $group: {
              _id: "$conversationId",
              count: { $sum: 1 },
            },
          },
        ])
      : [];

  const unreadCountByConversationId = new Map(
    unreadCounts.map((entry) => [entry._id.toString(), entry.count])
  );

  res.status(200).json({
    conversations: conversations.map((conversation) => ({
      ...serializeConversation(conversation, currentUserId, profileByUserId),
      unreadCount: unreadCountByConversationId.get(conversation._id.toString()) ?? 0,
    })),
    unreadCount: unreadCounts.reduce((total, entry) => total + entry.count, 0),
  });
});

export const getChatMessages = asyncHandler(
  async (req: Request<{ conversationId: string }>, res: Response) => {
    const currentUserId = req.user!.id;
    const conversationId = String(req.params.conversationId ?? "").trim();

    if (!isValidObjectId(conversationId)) {
      return res.status(400).json({ message: "A valid conversation id is required" });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation || !conversation.participantIds.some((id) => id.toString() === currentUserId)) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    const counterpartUserId = getCounterpartUserId(conversation.participantIds, currentUserId);
    const profile = counterpartUserId
      ? await Profile.findOne({ userId: counterpartUserId })
      : null;

    const messages = await Message.find({ conversationId }).sort({ createdAt: 1 });

    await Promise.all([
      Message.updateMany(
        {
          conversationId,
          readAt: null,
          recipientUserId: currentUserId,
        },
        {
          $set: { readAt: new Date() },
        }
      ),
      Notification.updateMany(
        {
          conversationId,
          readAt: null,
          type: "new_message",
          userId: currentUserId,
        },
        {
          $set: { readAt: new Date() },
        }
      ),
    ]);

    res.status(200).json({
      conversation: {
        ...serializeConversation(
          conversation,
          currentUserId,
          new Map(
            profile
              ? [
                  [
                    profile.userId.toString(),
                    {
                      ...profile.toObject(),
                      userId: profile.userId.toString(),
                    },
                  ],
                ]
              : []
          )
        ),
        unreadCount: 0,
      },
      messages: messages.map((message) => ({
        ...message.toObject(),
        _id: message._id.toString(),
        conversationId: message.conversationId.toString(),
        createdAt: new Date(message.createdAt).toISOString(),
        readAt: message.readAt ? new Date(message.readAt).toISOString() : null,
        recipientUserId: message.recipientUserId.toString(),
        senderUserId: message.senderUserId.toString(),
      })),
    });
  }
);

export const sendChatMessage = asyncHandler(
  async (
    req: Request<{ conversationId: string }, unknown, MessageBody>,
    res: Response
  ) => {
    const currentUserId = req.user!.id;
    const conversationId = String(req.params.conversationId ?? "").trim();
    const content = String(req.body.content ?? "").trim();

    if (!isValidObjectId(conversationId)) {
      return res.status(400).json({ message: "A valid conversation id is required" });
    }

    if (!content) {
      return res.status(400).json({ message: "Message content is required" });
    }

    if (content.length > 1000) {
      return res.status(400).json({ message: "Message must be 1000 characters or fewer" });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation || !conversation.participantIds.some((id) => id.toString() === currentUserId)) {
      return res.status(404).json({ message: "Conversation not found" });
    }

    const interest = await Like.findById(conversation.interestId).select("status");
    if (!interest || interest.status !== "accepted") {
      return res.status(400).json({ message: "Chat is only available for accepted interests" });
    }

    const recipientUserId = getCounterpartUserId(conversation.participantIds, currentUserId);

    if (!recipientUserId) {
      return res.status(400).json({ message: "Conversation participant not found" });
    }

    const message = await Message.create({
      content,
      conversationId,
      recipientUserId,
      senderUserId: currentUserId,
    });

    conversation.lastMessageAt = message.createdAt;
    conversation.lastMessageText =
      content.length > 120 ? `${content.slice(0, 117)}...` : content;
    await conversation.save();

    await createNotificationForMessage({
      actorUserId: currentUserId,
      conversationId,
      userId: recipientUserId,
    });

    res.status(201).json({
      message: {
        ...message.toObject(),
        _id: message._id.toString(),
        conversationId: message.conversationId.toString(),
        createdAt: new Date(message.createdAt).toISOString(),
        readAt: null,
        recipientUserId: message.recipientUserId.toString(),
        senderUserId: message.senderUserId.toString(),
      },
    });
  }
);

const createNotificationForMessage = async (input: {
  actorUserId: string;
  conversationId: string;
  userId: string;
}) => {
  await Notification.create({
    actorUserId: input.actorUserId,
    conversationId: input.conversationId,
    message: "You received a new message in your chat.",
    title: "New chat message",
    type: "new_message",
    userId: input.userId,
  });
};
