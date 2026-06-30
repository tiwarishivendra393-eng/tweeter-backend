import User from "../models/User.js";
import generateToken from "../utils/generateToken.js";
import ApiError from "../utils/ApiError.js";
import { ensureAdminEmail } from "../utils/ensureAdmin.js";

export const register = async (req, res, next) => {
  try {
    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const existing = await User.findOne({ email });
    if (existing) {
      throw new ApiError(400, "Email already registered");
    }

    const user = await User.create({
      name,
      email,
      password,
      headline: "New member",
      avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=6366f1&color=fff&size=128`,
      coverPhoto:
        "https://images.unsplash.com/photo-1557683316-973673baf926?w=1200&h=300&fit=crop",
      location: "",
      about: "",
      profileViews: 0,
    });
    const token = generateToken(user._id);

    res.status(201).json({
      success: true,
      message: "Registration successful",
      data: { user: user.toPublicJSON(), token },
    });
  } catch (error) {
    next(error);
  }
};

export const login = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const { password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.comparePassword(password))) {
      throw new ApiError(401, "Invalid email or password");
    }

    await ensureAdminEmail(user);

    const token = generateToken(user._id);

    res.json({
      success: true,
      message: "Login successful",
      data: { user: user.toPublicJSON(), token },
    });
  } catch (error) {
    next(error);
  }
};

export const getMe = async (req, res, next) => {
  try {
    const user = await ensureAdminEmail(req.user);
    res.json({
      success: true,
      message: "User fetched",
      data: { user: user.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};
