import type { Request, Response } from "express";
import bcrypt from "bcryptjs";

import User, { type UserDocument } from "../models/User";
import asyncHandler from "../utils/asyncHandler";
import generateToken from "../utils/generateToken";
import { isValidEmail } from "../utils/validators";

interface AuthBody {
  email?: unknown;
  password?: unknown;
}

const formatAuthResponse = (user: UserDocument) => ({
  token: generateToken(user._id.toString()),
  user: {
    createdAt: user.createdAt,
    email: user.email,
    id: user._id.toString(),
  },
});

export const signup = asyncHandler(
  async (req: Request<Record<string, never>, unknown, AuthBody>, res: Response) => {
    const email = String(req.body.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(req.body.password ?? "");

    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required");
    }

    if (!isValidEmail(email)) {
      res.status(400);
      throw new Error("Please enter a valid email address");
    }

    if (password.length < 6) {
      res.status(400);
      throw new Error("Password must be at least 6 characters long");
    }

    const existingUser = await User.findOne({ email });
    if (existingUser) {
      return res
        .status(409)
        .json({ message: "An account with this email already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = await User.create({
      email,
      password: hashedPassword,
    });

    res.status(201).json(formatAuthResponse(user));
  }
);

export const login = asyncHandler(
  async (req: Request<Record<string, never>, unknown, AuthBody>, res: Response) => {
    const email = String(req.body.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(req.body.password ?? "");

    if (!email || !password) {
      res.status(400);
      throw new Error("Email and password are required");
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    res.status(200).json(formatAuthResponse(user));
  }
);
