import User from "../models/User.js";
import Connection from "../models/Connection.js";
import ApiError from "../utils/ApiError.js";
import { normalizeUsername } from "../utils/username.js";

const getConnectionsCount = async (userId) => {
  return Connection.countDocuments({
    status: "accepted",
    $or: [{ requester: userId }, { recipient: userId }],
  });
};

const formatUser = async (user) => {
  const connections = await getConnectionsCount(user._id);
  return { ...user.toPublicJSON(), connections };
};

export const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) throw new ApiError(404, "User not found");

    res.json({
      success: true,
      message: "User fetched",
      data: { user: await formatUser(user) },
    });
  } catch (error) {
    next(error);
  }
};

export const updateUser = async (req, res, next) => {
  try {
    if (req.user._id.toString() !== req.params.id) {
      throw new ApiError(403, "Not authorized to update this profile");
    }

    if (req.body.username !== undefined) {
      const username = normalizeUsername(req.body.username);
      const taken = await User.findOne({
        username,
        _id: { $ne: req.user._id },
      });
      if (taken) {
        throw new ApiError(400, "Username already taken");
      }
      req.user.username = username;
    }

    const allowed = [
      "name",
      "headline",
      "about",
      "location",
      "avatar",
      "coverPhoto",
      "experience",
      "education",
      "skills",
    ];

    allowed.forEach((field) => {
      if (req.body[field] !== undefined) {
        req.user[field] = req.body[field];
      }
    });

    await req.user.save();

    res.json({
      success: true,
      message: "Profile updated",
      data: { user: await formatUser(req.user) },
    });
  } catch (error) {
    if (error?.code === 11000) {
      return next(new ApiError(400, "Username already taken"));
    }
    next(error);
  }
};

export const searchUsers = async (req, res, next) => {
  try {
    const q = req.query.q || "";
    if (!q.trim()) {
      return res.json({
        success: true,
        message: "Search results",
        data: { users: [] },
      });
    }

    const users = await User.find({
      $or: [
        { name: { $regex: q, $options: "i" } },
        { username: { $regex: q.replace(/^@/, ""), $options: "i" } },
        { headline: { $regex: q, $options: "i" } },
      ],
    }).limit(10);

    const formatted = await Promise.all(users.map(formatUser));

    res.json({
      success: true,
      message: "Search results",
      data: { users: formatted },
    });
  } catch (error) {
    next(error);
  }
};
