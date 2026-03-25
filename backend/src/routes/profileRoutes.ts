import { Router } from "express";

import {
  createOrUpdateProfile,
  getProfilePhoto,
  getProfileById,
  getProfiles,
  uploadProfilePhoto,
  updateProfile,
} from "../controllers/profileController";
import { attachUserIfPresent, protect } from "../middleware/auth";
import { uploadProfilePhotoMiddleware } from "../middleware/profilePhotoUpload";

const router = Router();

router.get("/", attachUserIfPresent, getProfiles);
router.get("/photo/:objectKey", getProfilePhoto);
router.post("/photo", protect, uploadProfilePhotoMiddleware, uploadProfilePhoto);
router.get("/:id", getProfileById);
router.post("/", protect, createOrUpdateProfile);
router.put("/", protect, updateProfile);

export default router;
