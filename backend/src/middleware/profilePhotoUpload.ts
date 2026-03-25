import type { RequestHandler } from "express";
import multer, { type FileFilterCallback } from "multer";

const allowedMimeTypes = new Set(["image/avif", "image/jpeg", "image/png", "image/webp"]);

const upload = multer({
  fileFilter: (
    _req: Express.Request,
    file: Express.Multer.File,
    callback: FileFilterCallback
  ) => {
    if (!allowedMimeTypes.has(file.mimetype)) {
      callback(new Error("Profile photo must be JPG, PNG, WEBP, or AVIF"));
      return;
    }

    callback(null, true);
  },
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
  storage: multer.memoryStorage(),
}).single("photo");

export const uploadProfilePhotoMiddleware: RequestHandler = (req, res, next) => {
  upload(req, res, (error: unknown) => {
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
