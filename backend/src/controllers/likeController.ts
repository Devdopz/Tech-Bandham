import type { Request, Response } from "express";

import Conversation from "../models/Conversation";
import Like, { type LikeDocument } from "../models/Like";
import Notification from "../models/Notification";
import Profile from "../models/Profile";
import User from "../models/User";
import asyncHandler from "../utils/asyncHandler";
import { buildParticipantKey } from "../utils/chat";
import { isValidObjectId } from "../utils/validators";

interface LikeBody {
  likedUserId?: unknown;
}

interface InterestActionBody {
  action?: unknown;
}

type SerializedProfile = Record<string, unknown> & { userId: string };

const serializeProfile = (
  profile: SerializedProfile | null | undefined
) => profile ?? null;

const getInterestStatus = (interest: LikeDocument): "pending" | "accepted" | "rejected" =>
  interest.status === "accepted" || interest.status === "rejected" ? interest.status : "pending";

const getInterestUpdatedAt = (interest: LikeDocument): string =>
  new Date(interest.updatedAt ?? interest.respondedAt ?? interest.createdAt).toISOString();

const getCounterpartUserId = (interest: LikeDocument, currentUserId: string): string =>
  interest.userId.toString() === currentUserId
    ? interest.likedUserId.toString()
    : interest.userId.toString();

const buildInterestPayload = (
  interest: LikeDocument,
  currentUserId: string,
  profileByUserId: Map<string, SerializedProfile>,
  conversationIdByParticipantKey: Map<string, string>
) => {
  const counterpartUserId = getCounterpartUserId(interest, currentUserId);
  const participantKey = buildParticipantKey(currentUserId, counterpartUserId);
  const status = getInterestStatus(interest);

  return {
    ...interest.toObject(),
    conversationId:
      status === "accepted"
        ? conversationIdByParticipantKey.get(participantKey) ?? null
        : null,
    counterpartUserId,
    direction: interest.userId.toString() === currentUserId ? "outgoing" : "incoming",
    isMatch: status === "accepted",
    likedUserId: interest.likedUserId.toString(),
    profile: serializeProfile(profileByUserId.get(counterpartUserId)),
    respondedAt: interest.respondedAt ? new Date(interest.respondedAt).toISOString() : null,
    status,
    updatedAt: getInterestUpdatedAt(interest),
    userId: interest.userId.toString(),
  };
};

const createNotification = async (input: {
  actorUserId: string;
  conversationId?: string | null;
  interestId?: string | null;
  message: string;
  title: string;
  type: "interest_received" | "interest_accepted" | "interest_rejected" | "new_message";
  userId: string;
}) => {
  await Notification.create({
    actorUserId: input.actorUserId,
    conversationId: input.conversationId ?? null,
    interestId: input.interestId ?? null,
    message: input.message,
    title: input.title,
    type: input.type,
    userId: input.userId,
  });
};

export const likeUser = asyncHandler(
  async (req: Request<Record<string, never>, unknown, LikeBody>, res: Response) => {
    const likedUserId = String(req.body.likedUserId ?? "").trim();
    const currentUserId = req.user!.id;

    if (!likedUserId || !isValidObjectId(likedUserId)) {
      return res.status(400).json({ message: "A valid likedUserId is required" });
    }

    if (likedUserId === currentUserId) {
      return res.status(400).json({ message: "You cannot send interest to yourself" });
    }

    const [targetUser, existingOutgoingInterest, existingIncomingInterest] = await Promise.all([
      User.findById(likedUserId).select("_id"),
      Like.findOne({ likedUserId, userId: currentUserId }),
      Like.findOne({ likedUserId: currentUserId, userId: likedUserId }),
    ]);

    if (!targetUser) {
      return res.status(404).json({ message: "The selected user does not exist" });
    }

    if (existingIncomingInterest && getInterestStatus(existingIncomingInterest) === "pending") {
      return res.status(409).json({
        message: "This user already sent you interest. Open notifications to respond.",
      });
    }

    if (existingIncomingInterest && getInterestStatus(existingIncomingInterest) === "accepted") {
      return res.status(409).json({ message: "You are already connected with this user" });
    }

    if (existingOutgoingInterest) {
      const messageByStatus = {
        accepted: "You are already connected with this user",
        pending: "You already sent interest to this user",
        rejected: "This interest was already closed",
      } as const;
      const status = getInterestStatus(existingOutgoingInterest);

      return res.status(409).json({
        message: messageByStatus[status],
      });
    }

    const interest = await Like.create({
      likedUserId,
      status: "pending",
      userId: currentUserId,
    });

    await createNotification({
      actorUserId: currentUserId,
      interestId: interest._id.toString(),
      message: "Someone sent you interest and is waiting for your response.",
      title: "New interest received",
      type: "interest_received",
      userId: likedUserId,
    });

    res.status(201).json({
      isMatch: false,
      like: {
        ...interest.toObject(),
        likedUserId: interest.likedUserId.toString(),
        respondedAt: null,
        status: interest.status,
        updatedAt: getInterestUpdatedAt(interest),
        userId: interest.userId.toString(),
      },
      message: "Interest sent successfully",
    });
  }
);

export const respondToLike = asyncHandler(
  async (
    req: Request<{ id: string }, unknown, InterestActionBody>,
    res: Response
  ) => {
    const interestId = String(req.params.id ?? "").trim();
    const action = String(req.body.action ?? "").trim().toLowerCase();
    const currentUserId = req.user!.id;

    if (!isValidObjectId(interestId)) {
      return res.status(400).json({ message: "A valid interest id is required" });
    }

    if (action !== "accept" && action !== "reject") {
      return res.status(400).json({ message: "Action must be accept or reject" });
    }

    const interest = await Like.findById(interestId);

    if (!interest) {
      return res.status(404).json({ message: "Interest request not found" });
    }

    if (interest.likedUserId.toString() !== currentUserId) {
      return res.status(403).json({ message: "You can only respond to incoming interests" });
    }

    if (getInterestStatus(interest) !== "pending") {
      return res.status(400).json({ message: "This interest request was already handled" });
    }

    interest.status = action === "accept" ? "accepted" : "rejected";
    interest.respondedAt = new Date();
    await interest.save();

    let conversationId: string | null = null;

    if (interest.status === "accepted") {
      const participantKey = buildParticipantKey(interest.userId, interest.likedUserId);
      const existingConversation = await Conversation.findOne({ participantKey });
      const conversation =
        existingConversation ??
        (await Conversation.create({
          interestId: interest._id,
          participantIds: [interest.userId, interest.likedUserId],
          participantKey,
        }));

      conversationId = conversation._id.toString();

      await createNotification({
        actorUserId: currentUserId,
        conversationId,
        interestId: interest._id.toString(),
        message: "Your interest was accepted. You can start chatting now.",
        title: "Interest accepted",
        type: "interest_accepted",
        userId: interest.userId.toString(),
      });
    } else {
      await createNotification({
        actorUserId: currentUserId,
        interestId: interest._id.toString(),
        message: "Your interest was reviewed and declined.",
        title: "Interest declined",
        type: "interest_rejected",
        userId: interest.userId.toString(),
      });
    }

    await Notification.updateMany(
      {
        interestId: interest._id,
        readAt: null,
        type: "interest_received",
        userId: currentUserId,
      },
      {
        $set: { readAt: new Date() },
      }
    );

    res.status(200).json({
      isMatch: interest.status === "accepted",
      like: {
        ...interest.toObject(),
        conversationId,
        likedUserId: interest.likedUserId.toString(),
        respondedAt: interest.respondedAt?.toISOString() ?? null,
        status: interest.status,
        updatedAt: getInterestUpdatedAt(interest),
        userId: interest.userId.toString(),
      },
      message:
        interest.status === "accepted"
          ? "Interest accepted successfully"
          : "Interest rejected successfully",
    });
  }
);

export const getMyLikes = asyncHandler(async (req: Request, res: Response) => {
  const currentUserId = req.user!.id;

  const [outgoingInterests, incomingInterests, matches, conversations] = await Promise.all([
    Like.find({ userId: currentUserId }).sort({ updatedAt: -1, createdAt: -1 }),
    Like.find({ likedUserId: currentUserId }).sort({ updatedAt: -1, createdAt: -1 }),
    Like.find({
      status: "accepted",
      $or: [{ likedUserId: currentUserId }, { userId: currentUserId }],
    }).sort({ updatedAt: -1, createdAt: -1 }),
    Conversation.find({ participantIds: currentUserId }).select("_id participantKey"),
  ]);

  const allInterests = [...outgoingInterests, ...incomingInterests];
  const allCounterpartUserIds = Array.from(
    new Set(allInterests.map((interest) => getCounterpartUserId(interest, currentUserId)))
  );
  const profiles = await Profile.find({ userId: { $in: allCounterpartUserIds } });

  const profileByUserId = new Map(
    profiles.map((profile) => [
      profile.userId.toString(),
      {
        ...profile.toObject(),
        userId: profile.userId.toString(),
      },
    ])
  );
  const conversationIdByParticipantKey = new Map(
    conversations.map((conversation) => [conversation.participantKey, conversation._id.toString()])
  );

  const serializedOutgoing = outgoingInterests.map((interest) =>
    buildInterestPayload(
      interest,
      currentUserId,
      profileByUserId,
      conversationIdByParticipantKey
    )
  );
  const serializedIncoming = incomingInterests.map((interest) =>
    buildInterestPayload(
      interest,
      currentUserId,
      profileByUserId,
      conversationIdByParticipantKey
    )
  );
  const serializedMatches = matches.map((interest) =>
    buildInterestPayload(
      interest,
      currentUserId,
      profileByUserId,
      conversationIdByParticipantKey
    )
  );

  res.status(200).json({
    incoming: serializedIncoming,
    incomingUserIds: serializedIncoming.map((interest) => interest.counterpartUserId),
    likedUserIds: serializedOutgoing
      .filter((interest) => interest.status !== "rejected")
      .map((interest) => interest.likedUserId),
    likes: serializedOutgoing,
    matchedUserIds: serializedMatches.map((interest) => interest.counterpartUserId),
    matches: serializedMatches,
    outgoing: serializedOutgoing,
    pendingIncomingCount: serializedIncoming.filter((interest) => interest.status === "pending")
      .length,
    pendingOutgoingCount: serializedOutgoing.filter((interest) => interest.status === "pending")
      .length,
  });
});
