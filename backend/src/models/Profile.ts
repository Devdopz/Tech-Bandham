import {
  HydratedDocument,
  Model,
  Schema,
  Types,
  model,
  models,
} from "mongoose";

import { genderOptions, type Gender } from "../constants/profile";

export interface ProfileRecord {
  age: number;
  avatarUrl: string;
  bio: string;
  createdAt: Date;
  district: string;
  gender: Gender;
  githubUrl: string;
  interestedIn: Gender[];
  name: string;
  role: string;
  skills: string[];
  userId: Types.ObjectId;
}

export type ProfileDocument = HydratedDocument<ProfileRecord>;

const profileSchema = new Schema<ProfileRecord>(
  {
    age: {
      max: 100,
      min: 18,
      required: true,
      type: Number,
    },
    avatarUrl: {
      default: "",
      trim: true,
      type: String,
    },
    bio: {
      default: "",
      maxlength: 600,
      trim: true,
      type: String,
    },
    district: {
      required: true,
      trim: true,
      type: String,
    },
    gender: {
      enum: genderOptions,
      required: true,
      trim: true,
      type: String,
    },
    githubUrl: {
      default: "",
      trim: true,
      type: String,
    },
    interestedIn: [
      {
        enum: genderOptions,
        trim: true,
        type: String,
      },
    ],
    name: {
      required: true,
      trim: true,
      type: String,
    },
    role: {
      required: true,
      trim: true,
      type: String,
    },
    skills: [
      {
        trim: true,
        type: String,
      },
    ],
    userId: {
      ref: "User",
      required: true,
      type: Schema.Types.ObjectId,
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

profileSchema.index({ district: 1 });
profileSchema.index({ age: 1 });
profileSchema.index({ gender: 1 });
profileSchema.index({ role: 1 });
profileSchema.index({ skills: 1 });
profileSchema.index({ gender: 1, district: 1, age: 1 });

const Profile =
  (models.Profile as Model<ProfileRecord> | undefined) ??
  model<ProfileRecord>("Profile", profileSchema);

export default Profile;
