import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { validate } from "../validators/auth.validator.js";
import { uploadImage } from "../middleware/upload.js";
import {
  createPostValidation,
  commentValidation,
  sendPostValidation,
} from "../validators/post.validator.js";
import {
  getFeed,
  uploadPostImage,
  createPost,
  likePost,
  commentOnPost,
  repostPost,
  sendPost,
} from "../controllers/post.controller.js";

const router = Router();

router.get("/feed", protect, getFeed);
router.post(
  "/upload",
  protect,
  uploadImage.single("image"),
  uploadPostImage
);
router.post("/", protect, createPostValidation, validate, createPost);
router.post("/:id/like", protect, likePost);
router.post("/:id/comment", protect, commentValidation, validate, commentOnPost);
router.post("/:id/repost", protect, repostPost);
router.post("/:id/send", protect, sendPostValidation, validate, sendPost);

export default router;
