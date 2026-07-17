import Trending from "../models/Trending.js";
import News from "../models/News.js";
import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";

export const getTrending = async (req, res, next) => {
  try {
    const trending = await Trending.find().sort({ posts: -1 }).limit(10);
    res.json({
      success: true,
      message: "Trending fetched",
      data: {
        trending: trending.map((t) => ({
          id: t._id.toString(),
          topic: t.topic,
          posts: t.posts,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getNews = async (req, res, next) => {
  try {
    const news = await News.find().sort({ createdAt: -1 }).limit(10);
    res.json({
      success: true,
      message: "News fetched",
      data: {
        news: news.map((n) => ({
          id: n._id.toString(),
          title: n.title,
          source: n.source,
          time: n.time,
          readers: n.readers,
          url: n.url || "",
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getNotifications = async (req, res, next) => {
  try {
    const notifications = await Notification.find({
      recipient: req.user._id,
    })
      .populate("relatedUser", "name avatar")
      .sort({ createdAt: -1 })
      .limit(20);

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      read: false,
    });

    res.json({
      success: true,
      message: "Notifications fetched",
      data: {
        notifications: notifications.map((n) => n.toPublicJSON()),
        unreadCount,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const markNotificationRead = async (req, res, next) => {
  try {
    const notification = await Notification.findOne({
      _id: req.params.id,
      recipient: req.user._id,
    });

    if (!notification) throw new ApiError(404, "Notification not found");

    notification.read = true;
    await notification.save();

    res.json({
      success: true,
      message: "Notification marked as read",
      data: { notification: notification.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};
