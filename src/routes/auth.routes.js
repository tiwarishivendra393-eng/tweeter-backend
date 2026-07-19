import { Router } from "express";
import {
  register,
  login,
  getMe,
  forgotPassword,
  verifyOtp,
  recoveryLogin,
  resetPassword,
} from "../controllers/auth.controller.js";
import { protect } from "../middleware/auth.js";
import {
  registerValidation,
  loginValidation,
  forgotPasswordValidation,
  verifyOtpValidation,
  recoveryLoginValidation,
  resetPasswordValidation,
  validate,
} from "../validators/auth.validator.js";

const router = Router();

router.post("/register", registerValidation, validate, register);
router.post("/login", loginValidation, validate, login);
router.post("/forgot-password", forgotPasswordValidation, validate, forgotPassword);
router.post("/verify-otp", verifyOtpValidation, validate, verifyOtp);
router.post("/recovery-login", recoveryLoginValidation, validate, recoveryLogin);
router.post("/reset-password", resetPasswordValidation, validate, resetPassword);
router.get("/me", protect, getMe);

export default router;
