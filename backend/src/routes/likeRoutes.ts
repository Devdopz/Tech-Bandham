import { Router } from "express";

import { getMyLikes, likeUser } from "../controllers/likeController";
import { protect } from "../middleware/auth";

const router = Router();

router.post("/", protect, likeUser);
router.get("/mine", protect, getMyLikes);

export default router;
