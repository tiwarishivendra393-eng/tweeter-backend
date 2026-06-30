import { Router } from "express";
import { protect } from "../middleware/auth.js";
import {
  getSuggestions,
  sendConnection,
  acceptConnection,
  getConnections,
  getPendingRequests,
} from "../controllers/network.controller.js";

const router = Router();

router.get("/suggestions", protect, getSuggestions);
router.get("/requests", protect, getPendingRequests);
router.get("/connections", protect, getConnections);
router.post("/connect/:userId", protect, sendConnection);
router.patch("/connect/:userId", protect, acceptConnection);

export default router;
