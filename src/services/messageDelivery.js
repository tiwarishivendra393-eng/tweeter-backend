import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import User from "../models/User.js";
import createNotification from "../utils/createNotification.js";
import { getUnreadCountForUser } from "./unreadMessages.js";

export async function deliverMessage({ io, conversationId, senderId, text }) {
  const conversation = await Conversation.findById(conversationId);
  if (!conversation) return null;

  const message = await Message.create({
    conversation: conversation._id,
    sender: senderId,
    text,
  });

  conversation.lastMessage = text;
  conversation.lastMessageAt = new Date();
  await conversation.save();

  await message.populate("sender", "name avatar");
  const messageData = message.toPublicJSON();

  const recipientId = conversation.participants.find((p) => !p.equals(senderId));
  const sender = await User.findById(senderId);

  if (recipientId && sender) {
    await createNotification({
      recipient: recipientId,
      type: "message",
      message: `${sender.name} sent you a message`,
      relatedUser: senderId,
      io,
    });

    const unreadCount = await getUnreadCountForUser(recipientId);
    io?.to(`user:${recipientId.toString()}`).emit("unread_update", {
      unreadCount,
    });
  }

  io?.to(conversation._id.toString()).emit("new_message", {
    conversationId: conversation._id.toString(),
    message: messageData,
  });

  return messageData;
}
