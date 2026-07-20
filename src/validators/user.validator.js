import { body } from "express-validator";

const imageUrlOrUpload = (label) => (value) => {
  if (!value) return true;
  if (value.startsWith("/uploads/")) return true;
  try {
    new URL(value);
    return true;
  } catch {
    throw new Error(`${label} must be a valid URL or upload path`);
  }
};

export const updateUserValidation = [
  body("name").optional().trim().notEmpty().withMessage("Name cannot be empty"),
  body("username")
    .optional()
    .trim()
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
  body("headline").optional().trim(),
  body("about").optional().trim(),
  body("location").optional().trim(),
  body("avatar").optional({ values: "falsy" }).trim().custom(imageUrlOrUpload("Avatar")),
  body("coverPhoto")
    .optional({ values: "falsy" })
    .trim()
    .custom(imageUrlOrUpload("Cover photo")),
  body("experience").optional().isArray().withMessage("Experience must be an array"),
  body("experience.*.title").optional().trim().notEmpty(),
  body("experience.*.company").optional().trim().notEmpty(),
  body("experience.*.duration").optional().trim(),
  body("experience.*.description").optional().trim(),
  body("education").optional().isArray().withMessage("Education must be an array"),
  body("education.*.school").optional().trim().notEmpty(),
  body("education.*.degree").optional().trim(),
  body("education.*.years").optional().trim(),
  body("skills").optional().isArray().withMessage("Skills must be an array"),
  body("skills.*").optional().trim().notEmpty(),
];
