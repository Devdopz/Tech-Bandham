import jwt, { type SignOptions } from "jsonwebtoken";

import { getRequiredEnv } from "./env";

const generateToken = (userId: string): string => {
  const expiresIn = (process.env.JWT_EXPIRES_IN ?? "7d") as SignOptions["expiresIn"];

  return jwt.sign({ userId }, getRequiredEnv("JWT_SECRET"), {
    expiresIn,
  });
};

export default generateToken;
