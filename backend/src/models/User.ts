import {
  HydratedDocument,
  Model,
  Schema,
  model,
  models,
} from "mongoose";

export interface UserRecord {
  createdAt: Date;
  email: string;
  password: string;
}

export type UserDocument = HydratedDocument<UserRecord>;

const userSchema = new Schema<UserRecord>(
  {
    email: {
      lowercase: true,
      required: true,
      trim: true,
      type: String,
      unique: true,
    },
    password: {
      minlength: 6,
      required: true,
      type: String,
    },
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false,
    },
  }
);

userSchema.methods.toJSON = function toJSON(this: UserDocument) {
  const userObject = this.toObject() as Omit<UserRecord, "password"> & {
    password?: string;
  };
  delete userObject.password;
  return userObject;
};

const User =
  (models.User as Model<UserRecord> | undefined) ??
  model<UserRecord>("User", userSchema);

export default User;
