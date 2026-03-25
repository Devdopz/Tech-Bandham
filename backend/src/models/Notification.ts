import {
  HydratedDocument,
  Model,
  Schema,
  Types,
  model,
  models,
} from "mongoose";

export const notificationTypeValues = [
  "interest_received",
  "interest_accepted",
  "interest_rejected",
  "new_message",
] as const;

export type NotificationType = (typeof notificationTypeValues)[number];

export interface NotificationRecord {
  actorUserId: Types.ObjectId;
  conversationId?: Types.ObjectId | null;
  createdAt: Date;
  interestId?: Types.ObjectId | null;
  message: string;
  readAt: Date | null;
  title: string;
  type: NotificationType;
  userId: Types.ObjectId;
}

export type NotificationDocument = HydratedDocument<NotificationRecord>;

const notificationSchema = new Schema<NotificationRecord>(
  {
    actorUserId: {
      ref: "User",
      required: true,
      type: Schema.Types.ObjectId,
    },
    conversationId: {
      default: null,
      ref: "Conversation",
      type: Schema.Types.ObjectId,
    },
    interestId: {
      default: null,
      ref: "Like",
      type: Schema.Types.ObjectId,
    },
    message: {
      required: true,
      trim: true,
      type: String,
    },
    readAt: {
      default: null,
      type: Date,
    },
    title: {
      required: true,
      trim: true,
      type: String,
    },
    type: {
      enum: notificationTypeValues,
      required: true,
      type: String,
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

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, readAt: 1 });

const Notification =
  (models.Notification as Model<NotificationRecord> | undefined) ??
  model<NotificationRecord>("Notification", notificationSchema);

export default Notification;
