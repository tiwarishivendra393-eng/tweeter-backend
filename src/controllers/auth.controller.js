import crypto from "crypto";
import User from "../models/User.js";
import generateToken, {
  generateRecoveryToken,
  verifyRecoveryToken,
} from "../utils/generateToken.js";
import ApiError from "../utils/ApiError.js";
import { ensureAdminEmail } from "../utils/ensureAdmin.js";
import { sendOtpEmail, isEmailConfigured } from "../utils/sendEmail.js";
import {
  normalizeUsername,
  isValidUsernameFormat,
  USERNAME_RULES_MESSAGE,
} from "../utils/username.js";

const hashOtp = (code) =>
  crypto.createHash("sha256").update(String(code)).digest("hex");

const makeOtp = () => String(crypto.randomInt(100000, 1000000));

export const register = async (req, res, next) => {
  try {
    const name = req.body.name.trim();
    const email = req.body.email.trim().toLowerCase();
    const username = normalizeUsername(req.body.username);
    const { password } = req.body;

    if (!isValidUsernameFormat(username)) {
      throw new ApiError(400, USERNAME_RULES_MESSAGE);
    }

    const existingEmail = await User.findOne({ email });
    if (existingEmail) {
      throw new ApiError(400, "Email already registered");
    }

    const existingUsername = await User.findOne({ username });
    if (existingUsername) {
      throw new ApiError(400, "Username already taken");
    }

    const user = await User.create({
      name,
      username,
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
    if (error?.code === 11000) {
      const field = Object.keys(error.keyPattern || {})[0];
      if (field === "username") {
        return next(new ApiError(400, "Username already taken"));
      }
      if (field === "email") {
        return next(new ApiError(400, "Email already registered"));
      }
    }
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
    const user = await User.findOne({ email }).select("+otpHash +otpExpires");

    const genericMessage =
      "If that email is registered, we sent a 6-digit verification code to your inbox.";

    // Do not reveal whether the account exists
    if (!user) {
      return res.json({
        success: true,
        message: genericMessage,
        data: { emailSent: true },
      });
    }

    if (!isEmailConfigured()) {
      throw new ApiError(
        503,
        "Email service is not configured. Add SMTP_USER and SMTP_PASS (Gmail App Password) to backend/.env, then restart the server."
      );
    }

    const code = makeOtp();
    user.otpHash = hashOtp(code);
    user.otpExpires = new Date(Date.now() + 10 * 60 * 1000);
    await user.save({ validateBeforeSave: false });

    try {
      await sendOtpEmail(email, code);
    } catch (err) {
      console.error("[otp] email send failed:", err.message);
      user.otpHash = undefined;
      user.otpExpires = undefined;
      await user.save({ validateBeforeSave: false });
      throw new ApiError(
        502,
        "Could not send the verification email. Check SMTP/Resend settings and try again."
      );
    }

    // Never log or return the code in normal mode
    const allowDevOtp = process.env.ALLOW_DEV_OTP === "true";
    if (allowDevOtp) {
      console.log(`[otp:dev] ${email}: ${code}`);
    }

    res.json({
      success: true,
      message: "We sent a 6-digit verification code to your email. Check your inbox (and Spam).",
      data: {
        emailSent: true,
        ...(allowDevOtp ? { devCode: code } : {}),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const verifyOtp = async (req, res, next) => {
  try {
    const email = req.body.email.trim().toLowerCase();
    const code = String(req.body.code || "").trim();

    if (!/^\d{6}$/.test(code)) {
      throw new ApiError(400, "Enter the 6-digit code from your email");
    }

    const user = await User.findOne({ email }).select("+otpHash +otpExpires");
    if (
      !user ||
      !user.otpHash ||
      !user.otpExpires ||
      user.otpExpires.getTime() < Date.now() ||
      user.otpHash !== hashOtp(code)
    ) {
      throw new ApiError(400, "Invalid or expired verification code");
    }

    user.otpHash = undefined;
    user.otpExpires = undefined;
    await user.save({ validateBeforeSave: false });

    const recoveryToken = generateRecoveryToken(user._id);

    res.json({
      success: true,
      message: "Code verified",
      data: { recoveryToken, email },
    });
  } catch (error) {
    next(error);
  }
};

export const recoveryLogin = async (req, res, next) => {
  try {
    const { recoveryToken } = req.body;
    let decoded;
    try {
      decoded = verifyRecoveryToken(recoveryToken);
    } catch {
      throw new ApiError(400, "Invalid or expired recovery session. Request a new code.");
    }

    const user = await User.findById(decoded.id);
    if (!user) throw new ApiError(404, "User not found");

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

export const resetPassword = async (req, res, next) => {
  try {
    const { recoveryToken, password } = req.body;
    let decoded;
    try {
      decoded = verifyRecoveryToken(recoveryToken);
    } catch {
      throw new ApiError(400, "Invalid or expired recovery session. Request a new code.");
    }

    const user = await User.findById(decoded.id).select("+password");
    if (!user) throw new ApiError(404, "User not found");

    user.password = password;
    user.otpHash = undefined;
    user.otpExpires = undefined;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpires = undefined;
    await user.save();

    await ensureAdminEmail(user);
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
