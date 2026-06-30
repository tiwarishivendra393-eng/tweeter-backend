import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";

export async function getUnreadCountForUser(userId) {
  const conversations = await Conversation.find({
    participants: userId,
  }).select("_id");

  const conversationIds = conversations.map((c) => c._id);
  if (conversationIds.length === 0) return 0;

  return Message.countDocuments({
    conversation: { $in: conversationIds },
    sender: { $ne: userId },
    read: false,
  });
}
