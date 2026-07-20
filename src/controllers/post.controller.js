import Post from "../models/Post.js";
import Conversation from "../models/Conversation.js";
import ApiError from "../utils/ApiError.js";
import createNotification from "../utils/createNotification.js";
import { deliverMessage } from "../services/messageDelivery.js";

const populatePost = (query) =>
  query
    .populate("author", "name username headline avatar")
    .populate("comments.user", "name username avatar");

const formatPost = (post, userId) => post.toPublicJSON(userId);

export const getFeed = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;
    const topic = req.query.topic?.trim();

    const filter = topic
      ? { content: { $regex: topic.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), $options: "i" } }
      : {};

    const [posts, total] = await Promise.all([
      populatePost(Post.find(filter))
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Post.countDocuments(filter),
    ]);

    res.json({
      success: true,
      message: topic ? `Posts for "${topic}" fetched` : "Feed fetched",
      data: {
        posts: posts.map((p) => formatPost(p, req.user._id)),
        topic: topic || null,
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const uploadPostImage = async (req, res, next) => {
  try {
    if (!req.file) {
      throw new ApiError(400, "No image file provided");
    }
    const url = `/uploads/${req.file.filename}`;
    res.json({
      success: true,
      message: "Image uploaded",
      data: { url },
    });
  } catch (error) {
    next(error);
  }
};

export const createPost = async (req, res, next) => {
  try {
    const {
      content,
      image,
      postType = "text",
      eventDate,
      eventLocation,
      articleUrl,
      articleTitle,
    } = req.body;

    const post = await Post.create({
      author: req.user._id,
      content,
      postType,
      image: image || null,
      eventDate: eventDate || null,
      eventLocation: eventLocation || null,
      articleUrl: articleUrl || null,
      articleTitle: articleTitle || null,
    });

    const populated = await populatePost(Post.findById(post._id));

    res.status(201).json({
      success: true,
      message: "Post created",
      data: { post: formatPost(populated, req.user._id) },
    });
  } catch (error) {
    next(error);
  }
};

export const likePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) throw new ApiError(404, "Post not found");

    const userId = req.user._id;
    const index = post.likes.findIndex((id) => id.equals(userId));

    if (index > -1) {
      post.likes.splice(index, 1);
    } else {
      post.likes.push(userId);
      if (!post.author.equals(req.user._id)) {
        await createNotification({
          recipient: post.author,
          type: "like",
          message: `${req.user.name} liked your post`,
          relatedUser: req.user._id,
          relatedPost: post._id,
        });
      }
    }

    await post.save();
    const populated = await populatePost(Post.findById(post._id));

    res.json({
      success: true,
      message: index > -1 ? "Post unliked" : "Post liked",
      data: { post: formatPost(populated, req.user._id) },
    });
  } catch (error) {
    next(error);
  }
};

export const commentOnPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) throw new ApiError(404, "Post not found");

    post.comments.push({ user: req.user._id, text: req.body.text });
    await post.save();

    if (!post.author.equals(req.user._id)) {
      await createNotification({
        recipient: post.author,
        type: "comment",
        message: `${req.user.name} commented on your post`,
        relatedUser: req.user._id,
        relatedPost: post._id,
      });
    }

    const populated = await populatePost(Post.findById(post._id));

    res.json({
      success: true,
      message: "Comment added",
      data: { post: formatPost(populated, req.user._id) },
    });
  } catch (error) {
    next(error);
  }
};

export const repostPost = async (req, res, next) => {
  try {
    const original = await Post.findById(req.params.id).populate(
      "author",
      "name"
    );
    if (!original) throw new ApiError(404, "Post not found");

    original.shares += 1;
    await original.save();

    const repostContent = `Reposted from ${original.author.name}:\n\n${original.content}`;

    const repost = await Post.create({
      author: req.user._id,
      content: repostContent,
      postType: original.postType,
      image: original.image,
      eventDate: original.eventDate,
      eventLocation: original.eventLocation,
      articleUrl: original.articleUrl,
      articleTitle: original.articleTitle,
    });

    const populatedOriginal = await populatePost(Post.findById(original._id));
    const populatedRepost = await populatePost(Post.findById(repost._id));

    res.json({
      success: true,
      message: "Post reposted",
      data: {
        post: formatPost(populatedOriginal, req.user._id),
        repost: formatPost(populatedRepost, req.user._id),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const sendPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id).populate("author", "name");
    if (!post) throw new ApiError(404, "Post not found");

    const { conversationId } = req.body;
    const conversation = await Conversation.findById(conversationId);
    if (!conversation) throw new ApiError(404, "Conversation not found");

    const isParticipant = conversation.participants.some((p) =>
      p.equals(req.user._id)
    );
    if (!isParticipant) throw new ApiError(403, "Not authorized");

    const preview =
      post.content.length > 120
        ? `${post.content.slice(0, 120)}...`
        : post.content;
    const text = `Shared a post by ${post.author.name}:\n"${preview}"`;

    const io = req.app.get("io");
    await deliverMessage({
      io,
      conversationId: conversation._id.toString(),
      senderId: req.user._id,
      text,
    });

    res.json({
      success: true,
      message: "Post sent",
      data: { conversationId },
    });
  } catch (error) {
    next(error);
  }
};
