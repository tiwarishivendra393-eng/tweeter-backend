import crypto from "crypto";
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

export const forgotPassword = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const user = await User.findOne({ email }).select(
      "+resetPasswordToken +resetPasswordExpires"
    );

    // Always return the same message so we don't reveal whether the email exists.
    const genericMessage =
      "If that email is registered, you will receive a password reset link.";

    if (!user) {
      return res.json({
        success: true,
        message: genericMessage,
        data: {},
      });
    }

    const rawToken = crypto.randomBytes(32).toString("hex");
    user.resetPasswordToken = crypto
      .createHash("sha256")
      .update(rawToken)
      .digest("hex");
    user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
    await user.save({ validateBeforeSave: false });

    const clientUrl = (process.env.CLIENT_URL || "http://localhost:5173").replace(
      /\/$/,
      ""
    );
    const resetUrl = `${clientUrl}/reset-password?token=${rawToken}`;

    // No email provider configured yet — log the link for local/dev recovery.
    console.log(`[password-reset] ${email}: ${resetUrl}`);

    const data = {};
    // Expose the link in non-production so the UI can show it for testing.
    if (process.env.NODE_ENV !== "production") {
      data.resetUrl = resetUrl;
    }

    res.json({
      success: true,
      message: genericMessage,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req, res, next) => {
  try {
    const { token, password } = req.body;
    const hashedToken = crypto.createHash("sha256").update(token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpires: { $gt: new Date() },
    }).select("+resetPasswordToken +resetPasswordExpires +password");

    if (!user) {
      throw new ApiError(400, "Invalid or expired reset link");
    }

    user.password = password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    const authToken = generateToken(user._id);

    res.json({
      success: true,
      message: "Password reset successful",
      data: { user: user.toPublicJSON(), token: authToken },
    });
  } catch (error) {
    next(error);
  }
};
