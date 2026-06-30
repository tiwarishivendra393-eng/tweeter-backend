import { body } from "express-validator";

export const createPostValidation = [
  body("content").trim().notEmpty().withMessage("Content is required"),
  body("postType")
    .optional()
    .isIn(["text", "media", "event", "article"])
    .withMessage("Invalid post type"),
  body("image")
    .optional({ values: "null" })
    .custom((value) => {
      if (!value) return true;
      if (value.startsWith("/uploads/")) return true;
      try {
        new URL(value);
        return true;
      } catch {
        throw new Error("Image must be a valid URL or upload path");
      }
    }),
  body("eventDate").optional().trim(),
  body("eventLocation").optional().trim(),
  body("articleUrl")
    .optional()
    .custom((value, { req }) => {
      if (req.body.postType !== "article" || !value) return true;
      try {
        new URL(value);
        return true;
      } catch {
        throw new Error("Article URL must be valid");
      }
    }),
  body("articleTitle").optional().trim(),
];

export const commentValidation = [
  body("text").trim().notEmpty().withMessage("Comment text is required"),
];

export const sendPostValidation = [
  body("conversationId").notEmpty().withMessage("Conversation ID is required"),
];
