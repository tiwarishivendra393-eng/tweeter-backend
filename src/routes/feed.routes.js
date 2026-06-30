import { Router } from "express";
import { protect } from "../middleware/auth.js";
import {
  getTrending,
  getNews,
  getNotifications,
  markNotificationRead,
} from "../controllers/feed.controller.js";

const router = Router();

router.get("/trending", protect, getTrending);
router.get("/news", protect, getNews);

const notificationRouter = Router();
notificationRouter.get("/", protect, getNotifications);
notificationRouter.patch("/:id/read", protect, markNotificationRead);

export { router as feedRoutes, notificationRouter };
