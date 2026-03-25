import { Types } from "mongoose";

import Conversation from "../models/Conversation";
import Like from "../models/Like";
import { buildParticipantKey } from "./chat";

interface LegacyLikeRecord {
  _id: string;
  createdAt?: Date | string;
  likedUserId: string;
  respondedAt?: Date | string | null;
  status?: string;
  updatedAt?: Date | string;
  userId: string;
}

const toDate = (value: Date | string | null | undefined, fallback: Date): Date => {
  if (!value) {
    return fallback;
  }

  const parsedDate = new Date(value);
  return Number.isNaN(parsedDate.getTime()) ? fallback : parsedDate;
};

const getDirectionalKey = (interest: LegacyLikeRecord): string =>
  `${interest.userId}:${interest.likedUserId}`;

const toObjectId = (value: string): Types.ObjectId => new Types.ObjectId(value);

export const migrateLegacyLikes = async (): Promise<void> => {
  const legacyLikes = (await Like.collection
    .find({
      $or: [{ status: { $exists: false } }, { updatedAt: { $exists: false } }],
    })
    .toArray()) as unknown as LegacyLikeRecord[];

  if (legacyLikes.length === 0) {
    return;
  }

  const legacyByDirectionalKey = new Map(
    legacyLikes.map((interest) => [getDirectionalKey(interest), interest])
  );
  const processedIds = new Set<string>();

  for (const interest of legacyLikes) {
    if (processedIds.has(interest._id)) {
      continue;
    }

    const reverseInterest = legacyByDirectionalKey.get(`${interest.likedUserId}:${interest.userId}`);
    const fallbackCreatedAt = toDate(interest.createdAt, new Date());

    if (reverseInterest && reverseInterest._id !== interest._id && !processedIds.has(reverseInterest._id)) {
      const firstInterest =
        toDate(interest.createdAt, fallbackCreatedAt) <=
        toDate(reverseInterest.createdAt, fallbackCreatedAt)
          ? interest
          : reverseInterest;
      const secondInterest = firstInterest._id === interest._id ? reverseInterest : interest;
      const respondedAt = toDate(secondInterest.createdAt, fallbackCreatedAt);

      await Like.collection.updateOne(
        { _id: toObjectId(firstInterest._id) },
        {
          $set: {
            respondedAt,
            status: "accepted",
            updatedAt: respondedAt,
          },
        }
      );
      await Like.collection.deleteOne({ _id: toObjectId(secondInterest._id) });

      const participantKey = buildParticipantKey(firstInterest.userId, firstInterest.likedUserId);
      const existingConversation = await Conversation.findOne({ participantKey }).select("_id");

      if (!existingConversation) {
        await Conversation.create({
          interestId: firstInterest._id,
          lastMessageAt: null,
          lastMessageText: "",
          participantIds: [firstInterest.userId, firstInterest.likedUserId],
          participantKey,
        });
      }

      processedIds.add(firstInterest._id);
      processedIds.add(secondInterest._id);
      continue;
    }

    await Like.collection.updateOne(
      { _id: toObjectId(interest._id) },
      {
        $set: {
          respondedAt: interest.respondedAt ?? null,
          status: interest.status ?? "pending",
          updatedAt: toDate(interest.updatedAt, fallbackCreatedAt),
        },
      }
    );

    processedIds.add(interest._id);
  }

  console.log(`Migrated ${legacyLikes.length} legacy interest record(s)`);
};
