import { Router } from "express";
import { protect } from "../middleware/auth.js";
import { validate } from "../validators/auth.validator.js";
import { updateUserValidation } from "../validators/user.validator.js";
import {
  getUserById,
  updateUser,
  searchUsers,
} from "../controllers/user.controller.js";

const router = Router();

router.get("/search", protect, searchUsers);
router.get("/:id", protect, getUserById);
router.put("/:id", protect, updateUserValidation, validate, updateUser);

export default router;
