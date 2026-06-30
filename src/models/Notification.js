import mongoose from "mongoose";

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["connection", "like", "comment", "message", "job", "general"],
      default: "general",
    },
    message: { type: String, required: true },
    read: { type: Boolean, default: false },
    relatedUser: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    relatedPost: { type: mongoose.Schema.Types.ObjectId, ref: "Post" },
  },
  { timestamps: true }
);

notificationSchema.methods.toPublicJSON = function () {
  return {
    id: this._id.toString(),
    type: this.type,
    message: this.message,
    read: this.read,
    createdAt: this.createdAt,
    relatedUser: this.relatedUser
      ? {
          id: this.relatedUser._id?.toString(),
          name: this.relatedUser.name,
          avatar: this.relatedUser.avatar,
        }
      : null,
  };
};

const Notification = mongoose.model("Notification", notificationSchema);
export default Notification;
