import { Router } from "express";
import { protect } from "../middleware/auth.js";
import {
  getSavedItems,
  toggleSavedPost,
  toggleSavedJob,
} from "../controllers/saved.controller.js";

const router = Router();

router.get("/", protect, getSavedItems);
router.post("/posts/:postId", protect, toggleSavedPost);
router.post("/jobs/:jobId", protect, toggleSavedJob);

export default router;
