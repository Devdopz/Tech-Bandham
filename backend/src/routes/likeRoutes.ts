import { Router } from "express";

import { getMyLikes, likeUser, respondToLike } from "../controllers/likeController";
import { protect } from "../middleware/auth";

const router = Router();

router.post("/", protect, likeUser);
router.get("/mine", protect, getMyLikes);
router.patch("/:id", protect, respondToLike);

export default router;
