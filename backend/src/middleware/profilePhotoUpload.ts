import fs from "node:fs";
import path from "node:path";

import type { RequestHandler } from "express";
import multer from "multer";

const profileUploadDirectory = path.join(process.cwd(), "uploads", "profiles");
const allowedMimeTypes = new Set(["image/avif", "image/jpeg", "image/png", "image/webp"]);
const extensionByMimeType: Record<string, string> = {
  "image/avif": "avif",
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

fs.mkdirSync(profileUploadDirectory, { recursive: true });

const storage = multer.diskStorage({
  destination: (_req, _file, callback) => {
    callback(null, profileUploadDirectory);
  },
  filename: (_req, file, callback) => {
    const fileExtension = extensionByMimeType[file.mimetype] ?? "jpg";
    callback(null, `profile-${Date.now()}-${Math.round(Math.random() * 1e9)}.${fileExtension}`);
  },
});

const upload = multer({
  fileFilter: (_req, file, callback) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new Error("Profile photo must be JPG, PNG, WEBP, or AVIF"));
      return;
    }

    callback(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  storage,
}).single("photo");

export const uploadProfilePhotoMiddleware: RequestHandler = (req, res, next) => {
  upload(req, res, (error) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError && error.code === "LIMIT_FILE_SIZE") {
      res.status(400).json({ message: "Profile photo must be 5 MB or smaller" });
      return;
    }

    res.status(400).json({
      message: error instanceof Error ? error.message : "Unable to upload profile photo",
    });
  });
};
