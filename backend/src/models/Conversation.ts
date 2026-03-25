import {
  HydratedDocument,
  Model,
  Schema,
  Types,
  model,
  models,
} from "mongoose";

export interface ConversationRecord {
  createdAt: Date;
  interestId: Types.ObjectId;
  lastMessageAt: Date | null;
  lastMessageText: string;
  participantIds: Types.ObjectId[];
  participantKey: string;
}

export type ConversationDocument = HydratedDocument<ConversationRecord>;

const conversationSchema = new Schema<ConversationRecord>(
  {
    interestId: {
      ref: "Like",
      required: true,
      type: Schema.Types.ObjectId,
    },
    lastMessageAt: {
      default: null,
      type: Date,
    },
    lastMessageText: {
      default: "",
      trim: true,
      type: String,
    },
    participantIds: [
      {
        ref: "User",
        required: true,
        type: Schema.Types.ObjectId,
      },
    ],
    participantKey: {
      required: true,
      trim: true,
      type: String,
      unique: true,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

conversationSchema.index({ participantIds: 1, lastMessageAt: -1 });

const Conversation =
  (models.Conversation as Model<ConversationRecord> | undefined) ??
  model<ConversationRecord>("Conversation", conversationSchema);

export default Conversation;
