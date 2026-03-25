import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";

import User from "../models/User";
import type { AuthenticatedUser } from "../types/auth";
import { getRequiredEnv } from "../utils/env";

const resolveUserIdFromToken = (token: string): string => {
  const decoded = jwt.verify(token, getRequiredEnv("JWT_SECRET"));

  if (typeof decoded !== "object" || decoded === null || !("userId" in decoded)) {
    throw new Error("Invalid token payload");
  }

  const { userId } = decoded;
  if (typeof userId !== "string") {
    throw new Error("Invalid token payload");
  }

  return userId;
};

const resolveUserFromToken = async (
  token: string
): Promise<AuthenticatedUser | null> => {
  const userId = resolveUserIdFromToken(token);
  const user = await User.findById(userId).select("_id email createdAt");

  if (!user) {
    return null;
  }

  return {
    createdAt: user.createdAt,
    email: user.email,
    id: user._id.toString(),
  };
};

export const protect = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  const authHeader = req.headers.authorization ?? "";

  if (!authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ message: "Authorization token is required" });
  }

  const token = authHeader.split(" ")[1];

  try {
    const user = await resolveUserFromToken(token);
    if (!user) {
      return res.status(401).json({ message: "User not found for this token" });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};

export const attachUserIfPresent = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void | Response> => {
  const authHeader = req.headers.authorization ?? "";

  if (!authHeader.startsWith("Bearer ")) {
    next();
    return;
  }

  const token = authHeader.split(" ")[1];

  try {
    const user = await resolveUserFromToken(token);
    if (!user) {
      return res.status(401).json({ message: "User not found for this token" });
    }

    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid or expired token" });
  }
};
