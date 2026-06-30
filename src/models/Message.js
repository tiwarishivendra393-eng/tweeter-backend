import mongoose from "mongoose";

const messageSchema = new mongoose.Schema(
  {
    conversation: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Conversation",
      required: true,
    },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

messageSchema.methods.toPublicJSON = function () {
  return {
    id: this._id.toString(),
    senderId: this.sender._id?.toString() || this.sender.toString(),
    text: this.text,
    timestamp: this.createdAt,
    read: this.read,
  };
};

const Message = mongoose.model("Message", messageSchema);
export default Message;
