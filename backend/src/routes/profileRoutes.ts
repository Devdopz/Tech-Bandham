import { Router } from "express";

import {
  createOrUpdateProfile,
  getProfileById,
  getProfiles,
  updateProfile,
} from "../controllers/profileController";
import { attachUserIfPresent, protect } from "../middleware/auth";

const router = Router();

router.get("/", attachUserIfPresent, getProfiles);
router.get("/:id", getProfileById);
router.post("/", protect, createOrUpdateProfile);
router.put("/", protect, updateProfile);

export default router;
