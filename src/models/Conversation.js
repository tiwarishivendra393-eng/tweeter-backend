import mongoose from "mongoose";

const conversationSchema = new mongoose.Schema(
  {
    legacyId: { type: String, unique: true, sparse: true },
    participants: [
      { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    ],
    lastMessage: { type: String, default: "" },
    lastMessageAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

conversationSchema.methods.toPublicJSON = function (currentUserId) {
  const other = this.participants.find(
    (p) => p._id.toString() !== currentUserId.toString()
  );

  return {
    id: this._id.toString(),
    participantId: other?._id?.toString(),
    lastMessage: this.lastMessage,
    lastMessageTime: this.lastMessageAt,
    unread: this.unreadCount || 0,
    participant: other
      ? {
          id: other._id.toString(),
          name: other.name,
          username: other.username || "",
          headline: other.headline,
          avatar: other.avatar,
        }
      : null,
  };
};

const Conversation = mongoose.model("Conversation", conversationSchema);
export default Conversation;
