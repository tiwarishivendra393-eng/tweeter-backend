import mongoose from "mongoose";

const commentSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    text: { type: String, required: true },
  },
  { timestamps: true }
);

const postSchema = new mongoose.Schema(
  {
    legacyId: { type: String, unique: true, sparse: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    content: { type: String, required: true },
    postType: {
      type: String,
      enum: ["text", "media", "event", "article"],
      default: "text",
    },
    image: { type: String, default: null },
    eventDate: { type: String, default: null },
    eventLocation: { type: String, default: null },
    articleUrl: { type: String, default: null },
    articleTitle: { type: String, default: null },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    comments: [commentSchema],
    shares: { type: Number, default: 0 },
  },
  { timestamps: true }
);

postSchema.methods.toPublicJSON = function (currentUserId) {
  const author = this.author;
  const uid = currentUserId?.toString();

  return {
    id: this._id.toString(),
    authorId: author?._id?.toString() || author?.toString(),
    content: this.content,
    postType: this.postType || "text",
    image: this.image,
    eventDate: this.eventDate,
    eventLocation: this.eventLocation,
    articleUrl: this.articleUrl,
    articleTitle: this.articleTitle,
    timestamp: this.createdAt,
    likes: this.likes?.length || 0,
    likedByMe: uid
      ? this.likes?.some((id) => id.toString() === uid)
      : false,
    comments: this.comments?.length || 0,
    commentsList: (this.comments || []).map((c) => ({
      id: c._id.toString(),
      text: c.text,
      timestamp: c.createdAt,
      user: c.user?.name
        ? {
            id: c.user._id.toString(),
            name: c.user.name,
            username: c.user.username || "",
            avatar: c.user.avatar,
          }
        : null,
    })),
    shares: this.shares,
    author: author?.name
      ? {
          id: author._id.toString(),
          name: author.name,
          username: author.username || "",
          headline: author.headline,
          avatar:
            author.avatar && String(author.avatar).trim()
              ? author.avatar
              : `https://ui-avatars.com/api/?name=${encodeURIComponent(author.name)}&background=6366f1&color=fff&size=128`,
        }
      : null,
  };
};

const Post = mongoose.model("Post", postSchema);
export default Post;
