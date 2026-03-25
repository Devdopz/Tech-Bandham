import mongoose from "mongoose";

import { getRequiredEnv } from "../utils/env";

const getErrorMessage = (error: unknown): string => {
  if (error instanceof Error) {
    return error.message;
  }

  return "Unknown error";
};

const connectDB = async (): Promise<void> => {
  try {
    await mongoose.connect(getRequiredEnv("MONGODB_URI"));
    console.log("MongoDB connected");
  } catch (error) {
    console.error("MongoDB connection failed:", getErrorMessage(error));
    process.exit(1);
  }
};

export default connectDB;
