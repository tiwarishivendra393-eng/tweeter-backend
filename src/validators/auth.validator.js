import { body, validationResult } from "express-validator";
import ApiError from "../utils/ApiError.js";

export const validate = (req, res, next) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    const messages = errors.array().map((e) => e.msg);
    return next(new ApiError(400, "Validation failed", messages));
  }
  next();
};

export const registerValidation = [
  body("name")
    .trim()
    .notEmpty()
    .withMessage("Name is required")
    .isLength({ min: 2, max: 80 })
    .withMessage("Name must be between 2 and 80 characters"),
  body("username")
    .trim()
    .notEmpty()
    .withMessage("Username is required")
    .customSanitizer((value) =>
      String(value || "")
        .trim()
        .toLowerCase()
        .replace(/^@+/, "")
    )
    .matches(/^[a-z0-9_]{3,20}$/)
    .withMessage(
      "Username must be 3–20 characters: lowercase letters, numbers, and underscores only"
    ),
  body("email")
    .trim()
    .normalizeEmail()
    .isEmail()
    .withMessage("Valid email is required"),
  body("password")
    .isLength({ min: 6, max: 72 })
    .withMessage("Password must be between 6 and 72 characters")
    .matches(/[a-zA-Z]/)
    .withMessage("Password must include at least one letter")
    .matches(/[0-9]/)
    .withMessage("Password must include at least one number"),
];

export const loginValidation = [
  body("email")
    .trim()
    .normalizeEmail()
    .isEmail()
    .withMessage("Valid email is required"),
  body("password").notEmpty().withMessage("Password is required"),
];

export const forgotPasswordValidation = [
  body("email")
    .trim()
    .normalizeEmail()
    .isEmail()
    .withMessage("Valid email is required"),
];

export const verifyOtpValidation = [
  body("email")
    .trim()
    .normalizeEmail()
    .isEmail()
    .withMessage("Valid email is required"),
  body("code")
    .trim()
    .matches(/^\d{6}$/)
    .withMessage("Enter the 6-digit code"),
];

export const recoveryLoginValidation = [
  body("recoveryToken")
    .trim()
    .notEmpty()
    .withMessage("Recovery token is required"),
];

export const resetPasswordValidation = [
  body("recoveryToken")
    .trim()
    .notEmpty()
    .withMessage("Recovery token is required"),
  body("password")
    .isLength({ min: 6, max: 72 })
    .withMessage("Password must be between 6 and 72 characters")
    .matches(/[a-zA-Z]/)
    .withMessage("Password must include at least one letter")
    .matches(/[0-9]/)
    .withMessage("Password must include at least one number"),
];
