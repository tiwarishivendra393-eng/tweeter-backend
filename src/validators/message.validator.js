import { body } from "express-validator";

export const sendMessageValidation = [
  body("text").trim().notEmpty().withMessage("Message text is required"),
];

export const createConversationValidation = [
  body("participantId").notEmpty().withMessage("Participant ID is required"),
];
