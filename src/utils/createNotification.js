import Notification from "../models/Notification.js";

export default async function createNotification({
  recipient,
  type,
  message,
  relatedUser,
  relatedPost,
  io,
}) {
  if (!recipient) return;

  const recipientId = recipient.toString();
  const actorId = relatedUser?.toString?.();
  if (actorId && recipientId === actorId) return;

  await Notification.create({
    recipient,
    type,
    message,
    relatedUser,
    relatedPost,
  });

  if (io) {
    io.to(`user:${recipientId}`).emit("new_notification", { type });
  }
}
