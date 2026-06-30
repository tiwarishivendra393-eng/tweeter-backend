import User from "../models/User.js";
import Conversation from "../models/Conversation.js";
import { deliverMessage } from "./messageDelivery.js";

const DEFAULT_REPLIES = [
  "Thanks for reaching out! I'll get back to you soon.",
  "That sounds great — let me know if you want to discuss further.",
  "Appreciate the message! I'm tied up right now but wanted to acknowledge this.",
  "Good to hear from you. Let's connect on this soon.",
  "Noted! I'll follow up when I have a moment.",
];

const GREETING_REPLIES = [
  "Hey! How are you doing?",
  "Hi there — great to hear from you!",
  "Hello! Hope you're having a good day.",
];

const QUESTION_REPLIES = [
  "That's a good question. I'd need to look into it a bit more.",
  "Let me think on that and circle back with you.",
  "Interesting point — I'll share my thoughts soon.",
];

const THANKS_REPLIES = [
  "You're welcome!",
  "Happy to help anytime.",
  "No problem at all!",
];

const JOB_REPLIES = [
  "I'm open to new opportunities — feel free to share more details.",
  "Thanks for thinking of me for this. Send over the role info when you can.",
];

const pickRandom = (items) => items[Math.floor(Math.random() * items.length)];

export function generateBotReply(incomingText, botFirstName) {
  const text = incomingText.toLowerCase().trim();

  if (/^(hi|hello|hey|good morning|good afternoon|good evening)\b/.test(text)) {
    return pickRandom(GREETING_REPLIES);
  }
  if (/\b(thank|thanks|thx|appreciate)\b/.test(text)) {
    return pickRandom(THANKS_REPLIES);
  }
  if (/\?/.test(text) || /^(what|how|why|when|where|who|can you|could you|do you)\b/.test(text)) {
    return pickRandom(QUESTION_REPLIES);
  }
  if (/\b(job|role|position|hire|hiring|opportunity|interview)\b/.test(text)) {
    return pickRandom(JOB_REPLIES);
  }
  if (/\b(meet|coffee|call|chat|schedule)\b/.test(text)) {
    return `Sure, ${botFirstName} here — happy to find time for a quick chat. What works for you?`;
  }

  return pickRandom(DEFAULT_REPLIES);
}

export function scheduleAutoReply({ io, conversationId, humanSenderId, incomingText }) {
  const delayMs = 1500 + Math.floor(Math.random() * 2000);

  setTimeout(async () => {
    try {
      const conversation = await Conversation.findById(conversationId);
      if (!conversation) return;

      const botUserId = conversation.participants.find(
        (p) => !p.equals(humanSenderId)
      );
      if (!botUserId) return;

      const botUser = await User.findById(botUserId);
      if (!botUser?.legacyId) return;

      const firstName = botUser.name.split(" ")[0];
      const replyText = generateBotReply(incomingText, firstName);

      await deliverMessage({
        io,
        conversationId: conversation._id.toString(),
        senderId: botUserId,
        text: replyText,
      });
    } catch (error) {
      console.error("Auto-reply bot failed:", error.message);
    }
  }, delayMs);
}
