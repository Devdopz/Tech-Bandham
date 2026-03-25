import {
  HydratedDocument,
  Model,
  Schema,
  Types,
  model,
  models,
} from "mongoose";

export interface LikeRecord {
  createdAt: Date;
  likedUserId: Types.ObjectId;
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
    userId: {
      ref: "User",
      required: true,
      type: Schema.Types.ObjectId,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

likeSchema.index({ userId: 1, likedUserId: 1 }, { unique: true });

const Like =
  (models.Like as Model<LikeRecord> | undefined) ??
  model<LikeRecord>("Like", likeSchema);

export default Like;
