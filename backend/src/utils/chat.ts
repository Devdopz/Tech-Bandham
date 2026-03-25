import type { Types } from "mongoose";

export const buildParticipantKey = (
  firstUserId: Types.ObjectId | string,
  secondUserId: Types.ObjectId | string
): string => [String(firstUserId), String(secondUserId)].sort().join(":");
