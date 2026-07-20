import User from "../models/User.js";
import Post from "../models/Post.js";
import Job from "../models/Job.js";
import Message from "../models/Message.js";
import Notification from "../models/Notification.js";
import News from "../models/News.js";
import Trending from "../models/Trending.js";
import Connection from "../models/Connection.js";
import JobApplication from "../models/JobApplication.js";
import ApiError from "../utils/ApiError.js";
import createNotificationUtil from "../utils/createNotification.js";
import { normalizeUsername } from "../utils/username.js";
import {
  applicationStatusMessage,
  applicationToJSON,
} from "../utils/jobApplication.js";

const parsePagination = (query) => {
  const page = Math.max(1, parseInt(query.page) || 1);
  const limit = Math.min(100, Math.max(1, parseInt(query.limit) || 20));
  const skip = (page - 1) * limit;
  return { page, limit, skip };
};

const paginationMeta = (page, limit, total) => ({
  page,
  limit,
  total,
  pages: Math.ceil(total / limit) || 1,
});

// ─── Dashboard ───────────────────────────────────────────────────────────────

export const getStats = async (req, res, next) => {
  try {
    const [
      users,
      posts,
      jobs,
      messages,
      notifications,
      news,
      trending,
      connections,
      applications,
    ] = await Promise.all([
      User.countDocuments(),
      Post.countDocuments(),
      Job.countDocuments(),
      Message.countDocuments(),
      Notification.countDocuments(),
      News.countDocuments(),
      Trending.countDocuments(),
      Connection.countDocuments(),
      JobApplication.countDocuments(),
    ]);

    res.json({
      success: true,
      message: "Stats fetched",
      data: {
        stats: {
          users,
          posts,
          jobs,
          messages,
          notifications,
          news,
          trending,
          connections,
          applications,
        },
      },
    });
  } catch (error) {
    next(error);
  }
};

// ─── Users ───────────────────────────────────────────────────────────────────

export const listUsers = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.search) {
      const search = req.query.search.trim();
      filter.$or = [
        { name: { $regex: search, $options: "i" } },
        { email: { $regex: search, $options: "i" } },
      ];
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    res.json({
      success: true,
      message: "Users fetched",
      data: {
        users: users.map((u) => u.toPublicJSON()),
        pagination: paginationMeta(page, limit, total),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, "User not found");

    res.json({
      success: true,
      message: "User fetched",
      data: { user: user.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const createUser = async (req, res, next) => {
  try {
    const { name, email, password, role, headline, location, about, username } =
      req.body;

    if (!name || !email || !password) {
      throw new ApiError(400, "Name, email, and password are required");
    }

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) throw new ApiError(400, "Email already in use");

    let finalUsername = normalizeUsername(
      username ||
        String(name)
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "_")
          .replace(/^_|_$/g, "")
          .slice(0, 20)
    );
    if (!finalUsername || finalUsername.length < 3) {
      finalUsername = `user${Date.now().toString().slice(-8)}`;
    }
    if (await User.findOne({ username: finalUsername })) {
      throw new ApiError(400, "Username already taken");
    }

    const user = await User.create({
      name,
      username: finalUsername,
      email,
      password,
      role: role || "user",
      headline: headline || "",
      location: location || "",
      about: about || "",
    });

    res.status(201).json({
      success: true,
      message: "User created",
      data: { user: user.toPublicJSON() },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return next(new ApiError(400, "Username or email already taken"));
    }
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, "User not found");

    const allowed = [
      "name",
      "username",
      "email",
      "password",
      "role",
      "headline",
      "location",
      "about",
      "avatar",
      "coverPhoto",
      "skills",
    ];

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        user[key] = req.body[key];
      }
    }

    await user.save();

    res.json({
      success: true,
      message: "User updated",
      data: { user: user.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, "User not found");

    if (user.role === "admin") {
      const adminCount = await User.countDocuments({ role: "admin" });
      if (adminCount <= 1) {
        throw new ApiError(400, "Cannot delete the last admin user");
      }
    }

    await Promise.all([
      Post.deleteMany({ author: user._id }),
      Connection.deleteMany({
        $or: [{ requester: user._id }, { recipient: user._id }],
      }),
      Notification.deleteMany({
        $or: [{ recipient: user._id }, { relatedUser: user._id }],
      }),
      JobApplication.deleteMany({ user: user._id }),
      Message.deleteMany({ sender: user._id }),
    ]);

    await user.deleteOne();

    res.json({ success: true, message: "User deleted", data: {} });
  } catch (error) {
    next(error);
  }
};

// ─── Posts ───────────────────────────────────────────────────────────────────

export const listPosts = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.search) {
      filter.content = { $regex: req.query.search.trim(), $options: "i" };
    }

    const [posts, total] = await Promise.all([
      Post.find(filter)
        .populate("author", "name email avatar")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Post.countDocuments(filter),
    ]);

    res.json({
      success: true,
      message: "Posts fetched",
      data: {
        posts: posts.map((p) => p.toPublicJSON()),
        pagination: paginationMeta(page, limit, total),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id).populate(
      "author",
      "name email avatar"
    );
    if (!post) throw new ApiError(404, "Post not found");

    res.json({
      success: true,
      message: "Post fetched",
      data: { post: post.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const createPost = async (req, res, next) => {
  try {
    const { author, content, postType, image, eventDate, eventLocation, articleUrl, articleTitle } =
      req.body;

    if (!author || !content) {
      throw new ApiError(400, "Author and content are required");
    }

    const authorUser = await User.findById(author);
    if (!authorUser) throw new ApiError(404, "Author not found");

    const post = await Post.create({
      author,
      content,
      postType: postType || "text",
      image: image || null,
      eventDate: eventDate || null,
      eventLocation: eventLocation || null,
      articleUrl: articleUrl || null,
      articleTitle: articleTitle || null,
    });

    await post.populate("author", "name email avatar");

    res.status(201).json({
      success: true,
      message: "Post created",
      data: { post: post.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const updatePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) throw new ApiError(404, "Post not found");

    const allowed = [
      "content",
      "postType",
      "image",
      "eventDate",
      "eventLocation",
      "articleUrl",
      "articleTitle",
      "shares",
    ];

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        post[key] = req.body[key];
      }
    }

    if (req.body.author) {
      const authorUser = await User.findById(req.body.author);
      if (!authorUser) throw new ApiError(404, "Author not found");
      post.author = req.body.author;
    }

    await post.save();
    await post.populate("author", "name email avatar");

    res.json({
      success: true,
      message: "Post updated",
      data: { post: post.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const deletePost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.id);
    if (!post) throw new ApiError(404, "Post not found");

    await Notification.deleteMany({ relatedPost: post._id });
    await post.deleteOne();

    res.json({ success: true, message: "Post deleted", data: {} });
  } catch (error) {
    next(error);
  }
};

// ─── Jobs ────────────────────────────────────────────────────────────────────

export const listJobs = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.search) {
      const search = req.query.search.trim();
      filter.$or = [
        { title: { $regex: search, $options: "i" } },
        { company: { $regex: search, $options: "i" } },
      ];
    }

    const [jobs, total] = await Promise.all([
      Job.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Job.countDocuments(filter),
    ]);

    res.json({
      success: true,
      message: "Jobs fetched",
      data: {
        jobs: jobs.map((j) => j.toPublicJSON()),
        pagination: paginationMeta(page, limit, total),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) throw new ApiError(404, "Job not found");

    res.json({
      success: true,
      message: "Job fetched",
      data: { job: job.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const createJob = async (req, res, next) => {
  try {
    const { title, company, companyLogo, location, type, description, salary, postedBy } =
      req.body;

    if (!title || !company) {
      throw new ApiError(400, "Title and company are required");
    }

    const job = await Job.create({
      title,
      company,
      companyLogo: companyLogo || "",
      location: location || "",
      type: type || "Full-time",
      description: description || "",
      salary: salary || "",
      postedBy: postedBy || req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Job created",
      data: { job: job.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const updateJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) throw new ApiError(404, "Job not found");

    const allowed = [
      "title",
      "company",
      "companyLogo",
      "location",
      "type",
      "description",
      "salary",
      "postedBy",
    ];

    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        job[key] = req.body[key];
      }
    }

    await job.save();

    res.json({
      success: true,
      message: "Job updated",
      data: { job: job.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) throw new ApiError(404, "Job not found");

    await JobApplication.deleteMany({ job: job._id });
    await job.deleteOne();

    res.json({ success: true, message: "Job deleted", data: {} });
  } catch (error) {
    next(error);
  }
};

// ─── Messages ────────────────────────────────────────────────────────────────

const messageToAdminJSON = (msg) => ({
  id: msg._id.toString(),
  text: msg.text,
  read: msg.read,
  createdAt: msg.createdAt,
  sender: msg.sender?.name
    ? {
        id: msg.sender._id.toString(),
        name: msg.sender.name,
        email: msg.sender.email,
      }
    : null,
  conversation: msg.conversation?._id
    ? msg.conversation._id.toString()
    : msg.conversation?.toString(),
});

export const listMessages = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.search) {
      filter.text = { $regex: req.query.search.trim(), $options: "i" };
    }

    const [messages, total] = await Promise.all([
      Message.find(filter)
        .populate("sender", "name email")
        .populate("conversation")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Message.countDocuments(filter),
    ]);

    res.json({
      success: true,
      message: "Messages fetched",
      data: {
        messages: messages.map(messageToAdminJSON),
        pagination: paginationMeta(page, limit, total),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getMessage = async (req, res, next) => {
  try {
    const message = await Message.findById(req.params.id)
      .populate("sender", "name email")
      .populate("conversation");

    if (!message) throw new ApiError(404, "Message not found");

    res.json({
      success: true,
      message: "Message fetched",
      data: { message: messageToAdminJSON(message) },
    });
  } catch (error) {
    next(error);
  }
};

export const createMessage = async (req, res, next) => {
  try {
    const { conversation, sender, text } = req.body;

    if (!conversation || !sender || !text) {
      throw new ApiError(400, "Conversation, sender, and text are required");
    }

    const message = await Message.create({ conversation, sender, text });
    await message.populate("sender", "name email");

    res.status(201).json({
      success: true,
      message: "Message created",
      data: { message: messageToAdminJSON(message) },
    });
  } catch (error) {
    next(error);
  }
};

export const updateMessage = async (req, res, next) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) throw new ApiError(404, "Message not found");

    if (req.body.text !== undefined) message.text = req.body.text;
    if (req.body.read !== undefined) message.read = req.body.read;

    await message.save();
    await message.populate("sender", "name email");

    res.json({
      success: true,
      message: "Message updated",
      data: { message: messageToAdminJSON(message) },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteMessage = async (req, res, next) => {
  try {
    const message = await Message.findById(req.params.id);
    if (!message) throw new ApiError(404, "Message not found");

    await message.deleteOne();

    res.json({ success: true, message: "Message deleted", data: {} });
  } catch (error) {
    next(error);
  }
};

// ─── Notifications ───────────────────────────────────────────────────────────

const notificationToAdminJSON = (n) => ({
  id: n._id.toString(),
  type: n.type,
  message: n.message,
  read: n.read,
  createdAt: n.createdAt,
  recipient: n.recipient?.name
    ? {
        id: n.recipient._id.toString(),
        name: n.recipient.name,
        email: n.recipient.email,
      }
    : null,
  relatedUser: n.relatedUser?._id?.toString() || null,
  relatedPost: n.relatedPost?._id?.toString() || null,
});

export const listNotifications = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const [notifications, total] = await Promise.all([
      Notification.find()
        .populate("recipient", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(),
    ]);

    res.json({
      success: true,
      message: "Notifications fetched",
      data: {
        notifications: notifications.map(notificationToAdminJSON),
        pagination: paginationMeta(page, limit, total),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createNotification = async (req, res, next) => {
  try {
    const { recipient, type, message, relatedUser, relatedPost } = req.body;

    if (!recipient || !message) {
      throw new ApiError(400, "Recipient and message are required");
    }

    const notification = await Notification.create({
      recipient,
      type: type || "general",
      message,
      relatedUser: relatedUser || null,
      relatedPost: relatedPost || null,
    });

    await notification.populate("recipient", "name email");

    res.status(201).json({
      success: true,
      message: "Notification created",
      data: { notification: notificationToAdminJSON(notification) },
    });
  } catch (error) {
    next(error);
  }
};

export const updateNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) throw new ApiError(404, "Notification not found");

    const allowed = ["type", "message", "read", "relatedUser", "relatedPost"];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        notification[key] = req.body[key];
      }
    }

    await notification.save();
    await notification.populate("recipient", "name email");

    res.json({
      success: true,
      message: "Notification updated",
      data: { notification: notificationToAdminJSON(notification) },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findById(req.params.id);
    if (!notification) throw new ApiError(404, "Notification not found");

    await notification.deleteOne();

    res.json({ success: true, message: "Notification deleted", data: {} });
  } catch (error) {
    next(error);
  }
};

// ─── News ────────────────────────────────────────────────────────────────────

const newsToJSON = (n) => ({
  id: n._id.toString(),
  title: n.title,
  source: n.source,
  time: n.time,
  readers: n.readers,
  url: n.url || "",
  createdAt: n.createdAt,
});

export const listNews = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const [items, total] = await Promise.all([
      News.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      News.countDocuments(),
    ]);

    res.json({
      success: true,
      message: "News fetched",
      data: {
        news: items.map(newsToJSON),
        pagination: paginationMeta(page, limit, total),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createNews = async (req, res, next) => {
  try {
    const { title, source, time, readers, url } = req.body;
    if (!title) throw new ApiError(400, "Title is required");

    const item = await News.create({
      title,
      source: source || "",
      time: time || "",
      readers: readers || 0,
      url: url || "",
    });

    res.status(201).json({
      success: true,
      message: "News created",
      data: { news: newsToJSON(item) },
    });
  } catch (error) {
    next(error);
  }
};

export const updateNews = async (req, res, next) => {
  try {
    const item = await News.findById(req.params.id);
    if (!item) throw new ApiError(404, "News not found");

    const allowed = ["title", "source", "time", "readers", "url"];
    for (const key of allowed) {
      if (req.body[key] !== undefined) {
        item[key] = req.body[key];
      }
    }

    await item.save();

    res.json({
      success: true,
      message: "News updated",
      data: { news: newsToJSON(item) },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteNews = async (req, res, next) => {
  try {
    const item = await News.findById(req.params.id);
    if (!item) throw new ApiError(404, "News not found");

    await item.deleteOne();

    res.json({ success: true, message: "News deleted", data: {} });
  } catch (error) {
    next(error);
  }
};

// ─── Trending ────────────────────────────────────────────────────────────────

const trendingToJSON = (t) => ({
  id: t._id.toString(),
  topic: t.topic,
  posts: t.posts,
  createdAt: t.createdAt,
});

export const listTrending = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);

    const [items, total] = await Promise.all([
      Trending.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Trending.countDocuments(),
    ]);

    res.json({
      success: true,
      message: "Trending fetched",
      data: {
        trending: items.map(trendingToJSON),
        pagination: paginationMeta(page, limit, total),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createTrending = async (req, res, next) => {
  try {
    const { topic, posts } = req.body;
    if (!topic) throw new ApiError(400, "Topic is required");

    const item = await Trending.create({
      topic,
      posts: posts || 0,
    });

    res.status(201).json({
      success: true,
      message: "Trending created",
      data: { trending: trendingToJSON(item) },
    });
  } catch (error) {
    next(error);
  }
};

export const updateTrending = async (req, res, next) => {
  try {
    const item = await Trending.findById(req.params.id);
    if (!item) throw new ApiError(404, "Trending not found");

    if (req.body.topic !== undefined) item.topic = req.body.topic;
    if (req.body.posts !== undefined) item.posts = req.body.posts;

    await item.save();

    res.json({
      success: true,
      message: "Trending updated",
      data: { trending: trendingToJSON(item) },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTrending = async (req, res, next) => {
  try {
    const item = await Trending.findById(req.params.id);
    if (!item) throw new ApiError(404, "Trending not found");

    await item.deleteOne();

    res.json({ success: true, message: "Trending deleted", data: {} });
  } catch (error) {
    next(error);
  }
};

// ─── Connections ─────────────────────────────────────────────────────────────

const connectionToAdminJSON = (c) => ({
  id: c._id.toString(),
  status: c.status,
  createdAt: c.createdAt,
  requester: c.requester?.name
    ? {
        id: c.requester._id.toString(),
        name: c.requester.name,
        email: c.requester.email,
      }
    : null,
  recipient: c.recipient?.name
    ? {
        id: c.recipient._id.toString(),
        name: c.recipient.name,
        email: c.recipient.email,
      }
    : null,
});

export const listConnections = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const [connections, total] = await Promise.all([
      Connection.find(filter)
        .populate("requester", "name email")
        .populate("recipient", "name email")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      Connection.countDocuments(filter),
    ]);

    res.json({
      success: true,
      message: "Connections fetched",
      data: {
        connections: connections.map(connectionToAdminJSON),
        pagination: paginationMeta(page, limit, total),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateConnection = async (req, res, next) => {
  try {
    const connection = await Connection.findById(req.params.id);
    if (!connection) throw new ApiError(404, "Connection not found");

    if (req.body.status !== undefined) {
      connection.status = req.body.status;
    }

    await connection.save();
    await connection.populate("requester", "name email");
    await connection.populate("recipient", "name email");

    res.json({
      success: true,
      message: "Connection updated",
      data: { connection: connectionToAdminJSON(connection) },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteConnection = async (req, res, next) => {
  try {
    const connection = await Connection.findById(req.params.id);
    if (!connection) throw new ApiError(404, "Connection not found");

    await connection.deleteOne();

    res.json({ success: true, message: "Connection deleted", data: {} });
  } catch (error) {
    next(error);
  }
};

// ─── Job Applications ────────────────────────────────────────────────────────

const applicationToAdminJSON = (a) => applicationToJSON(a);

export const listApplications = async (req, res, next) => {
  try {
    const { page, limit, skip } = parsePagination(req.query);
    const filter = {};

    if (req.query.status) {
      filter.status = req.query.status;
    }

    const [applications, total] = await Promise.all([
      JobApplication.find(filter)
        .populate("user", "name email")
        .populate("job", "title company postedBy")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit),
      JobApplication.countDocuments(filter),
    ]);

    res.json({
      success: true,
      message: "Applications fetched",
      data: {
        applications: applications.map(applicationToAdminJSON),
        pagination: paginationMeta(page, limit, total),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateApplication = async (req, res, next) => {
  try {
    const application = await JobApplication.findById(req.params.id);
    if (!application) throw new ApiError(404, "Application not found");

    const job = await Job.findById(application.job);
    if (!job) throw new ApiError(404, "Job not found");

    if (job.postedBy?.toString() !== req.user._id.toString()) {
      throw new ApiError(
        403,
        "You can only update applications for jobs you posted"
      );
    }

    const previousStatus = application.status;

    if (req.body.status !== undefined) {
      application.status = req.body.status;
    }

    await application.save();
    await application.populate("user", "name email avatar");
    await application.populate("job", "title company postedBy");

    if (
      req.body.status !== undefined &&
      previousStatus !== application.status &&
      application.user
    ) {
      await createNotificationUtil({
        recipient: application.user._id,
        type: "job",
        message: applicationStatusMessage(application.status, application.job),
        io: req.app.get("io"),
      });
    }

    res.json({
      success: true,
      message: "Application updated",
      data: { application: applicationToAdminJSON(application) },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteApplication = async (req, res, next) => {
  try {
    const application = await JobApplication.findById(req.params.id);
    if (!application) throw new ApiError(404, "Application not found");

    await application.deleteOne();

    res.json({ success: true, message: "Application deleted", data: {} });
  } catch (error) {
    next(error);
  }
};
