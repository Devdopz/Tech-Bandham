import {
  HydratedDocument,
  Model,
  Schema,
  Types,
  model,
  models,
} from "mongoose";

export const interestStatusValues = ["pending", "accepted", "rejected"] as const;
export type InterestStatus = (typeof interestStatusValues)[number];

export interface LikeRecord {
  createdAt: Date;
  likedUserId: Types.ObjectId;
  respondedAt: Date | null;
  status: InterestStatus;
  updatedAt: Date;
  userId: Types.ObjectId;
}

export type LikeDocument = HydratedDocument<LikeRecord>;

const likeSchema = new Schema<LikeRecord>(
  {
    likedUserId: {
      ref: "User",
      required: true,
      type: Schema.Types.ObjectId,
    },
    respondedAt: {
      default: null,
      type: Date,
    },
    status: {
      default: "pending",
      enum: interestStatusValues,
      type: String,
    },
    userId: {
      ref: "User",
      required: true,
      type: Schema.Types.ObjectId,
    },
  },
  {
    timestamps: true,
  }
);

likeSchema.index({ userId: 1, likedUserId: 1 }, { unique: true });

const Like =
  (models.Like as Model<LikeRecord> | undefined) ??
  model<LikeRecord>("Like", likeSchema);

export default Like;
