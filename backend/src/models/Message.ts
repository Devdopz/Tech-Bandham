import {
  HydratedDocument,
  Model,
  Schema,
  Types,
  model,
  models,
} from "mongoose";

export interface MessageRecord {
  content: string;
  conversationId: Types.ObjectId;
  createdAt: Date;
  readAt: Date | null;
  recipientUserId: Types.ObjectId;
  senderUserId: Types.ObjectId;
}

export type MessageDocument = HydratedDocument<MessageRecord>;

const messageSchema = new Schema<MessageRecord>(
  {
    content: {
      maxlength: 1000,
      required: true,
      trim: true,
      type: String,
    },
    conversationId: {
      ref: "Conversation",
      required: true,
      type: Schema.Types.ObjectId,
    },
    readAt: {
      default: null,
      type: Date,
    },
    recipientUserId: {
      ref: "User",
      required: true,
      type: Schema.Types.ObjectId,
    },
    senderUserId: {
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

messageSchema.index({ conversationId: 1, createdAt: 1 });
messageSchema.index({ recipientUserId: 1, readAt: 1 });

const Message =
  (models.Message as Model<MessageRecord> | undefined) ??
  model<MessageRecord>("Message", messageSchema);

export default Message;
