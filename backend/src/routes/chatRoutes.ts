import { Router } from "express";

import {
  getChatMessages,
  getMyChats,
  sendChatMessage,
} from "../controllers/chatController";
import { protect } from "../middleware/auth";

const router = Router();

router.get("/", protect, getMyChats);
router.get("/:conversationId/messages", protect, getChatMessages);
router.post("/:conversationId/messages", protect, sendChatMessage);

export default router;
