import User from "../models/User.js";
import Connection from "../models/Connection.js";
import Notification from "../models/Notification.js";
import ApiError from "../utils/ApiError.js";
import createNotification from "../utils/createNotification.js";

export const getSuggestions = async (req, res, next) => {
  try {
    const userId = req.user._id;

    const existingConnections = await Connection.find({
      $or: [{ requester: userId }, { recipient: userId }],
    });

    const connectedIds = existingConnections.map((c) =>
      c.requester.equals(userId) ? c.recipient : c.requester
    );
    connectedIds.push(userId);

    const suggestions = await User.find({
      _id: { $nin: connectedIds },
    }).limit(8);

    const formatted = suggestions.map((u) => ({
      user: u.toPublicJSON(),
      mutualConnections: Math.floor(Math.random() * 15) + 1,
      status: null,
    }));

    res.json({
      success: true,
      message: "Suggestions fetched",
      data: { suggestions: formatted },
    });
  } catch (error) {
    next(error);
  }
};

export const sendConnection = async (req, res, next) => {
  try {
    const recipientId = req.params.userId;

    if (recipientId === req.user._id.toString()) {
      throw new ApiError(400, "Cannot connect with yourself");
    }

    const recipient = await User.findById(recipientId);
    if (!recipient) throw new ApiError(404, "User not found");

    const existing = await Connection.findOne({
      $or: [
        { requester: req.user._id, recipient: recipientId },
        { requester: recipientId, recipient: req.user._id },
      ],
    });

    if (existing) {
      throw new ApiError(400, "Connection already exists");
    }

    const connection = await Connection.create({
      requester: req.user._id,
      recipient: recipientId,
      status: "pending",
    });

    await createNotification({
      recipient: recipientId,
      type: "connection",
      message: `${req.user.name} sent you a connection request`,
      relatedUser: req.user._id,
      io: req.app.get("io"),
    });

    res.status(201).json({
      success: true,
      message: "Connection request sent",
      data: { connection },
    });
  } catch (error) {
    next(error);
  }
};

export const acceptConnection = async (req, res, next) => {
  try {
    const connection = await Connection.findOne({
      recipient: req.user._id,
      requester: req.params.userId,
      status: "pending",
    });

    if (!connection) throw new ApiError(404, "Connection request not found");

    connection.status = "accepted";
    await connection.save();

    await Notification.updateMany(
      {
        recipient: req.user._id,
        type: "connection",
        relatedUser: req.params.userId,
        read: false,
      },
      { read: true }
    );

    await createNotification({
      recipient: connection.requester,
      type: "connection",
      message: `${req.user.name} accepted your connection request`,
      relatedUser: req.user._id,
      io: req.app.get("io"),
    });

    res.json({
      success: true,
      message: "Connection accepted",
      data: { connection },
    });
  } catch (error) {
    next(error);
  }
};

export const getPendingRequests = async (req, res, next) => {
  try {
    const requests = await Connection.find({
      recipient: req.user._id,
      status: "pending",
    })
      .populate("requester", "name username headline avatar")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      message: "Pending requests fetched",
      data: {
        requests: requests.map((r) => ({
          id: r._id.toString(),
          user: r.requester.toPublicJSON(),
          createdAt: r.createdAt,
        })),
        count: requests.length,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getConnections = async (req, res, next) => {
  try {
    const connections = await Connection.find({
      status: "accepted",
      $or: [{ requester: req.user._id }, { recipient: req.user._id }],
    }).populate("requester recipient", "name username headline avatar");

    const users = connections.map((c) => {
      const other = c.requester._id.equals(req.user._id)
        ? c.recipient
        : c.requester;
      return other.toPublicJSON();
    });

    res.json({
      success: true,
      message: "Connections fetched",
      data: { connections: users },
    });
  } catch (error) {
    next(error);
  }
};
