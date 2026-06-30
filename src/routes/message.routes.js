import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { validate } from "../validators/auth.validator.js";
import {
  sendMessageValidation,
  createConversationValidation,
} from "../validators/message.validator.js";
import {
  getConversations,
  getUnreadCount,
  getMessages,
  sendMessage,
  createConversation,
} from "../controllers/message.controller.js";

const router = Router();

router.get("/", protect, getConversations);
router.get("/unread-count", protect, getUnreadCount);
router.post("/", protect, createConversationValidation, validate, createConversation);
router.get("/:id/messages", protect, getMessages);
router.post("/:id/messages", protect, sendMessageValidation, validate, sendMessage);

export default router;
