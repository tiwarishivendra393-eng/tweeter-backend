import User from "../models/User.js";
import { defaultAvatarUrl } from "./avatar.js";
import { normalizeUsername, isValidUsernameFormat } from "./username.js";

export async function ensureAdminEmail(user) {
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  if (!adminEmail || user.email !== adminEmail || user.role === "admin") {
    return user;
  }
  user.role = "admin";
  await user.save();
  return user;
}

export async function findUserByIdWithAdmin(id) {
  const user = await User.findById(id);
  if (!user) return null;
  return ensureAdminEmail(user);
}

/** Backfill empty avatars with initials image URLs. */
export async function backfillMissingAvatars() {
  const users = await User.find({
    $or: [{ avatar: { $exists: false } }, { avatar: "" }, { avatar: null }],
  });
  for (const user of users) {
    user.avatar = defaultAvatarUrl(user.name);
    await user.save();
  }
  return users.length;
}

function slugFromName(name, email) {
  const fromName = normalizeUsername(
    String(name || "")
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, "_")
      .replace(/^_+|_+$/g, "")
  );
  if (isValidUsernameFormat(fromName)) return fromName;

  const fromEmail = normalizeUsername(
    String(email || "")
      .split("@")[0]
      .replace(/[^a-z0-9_]+/g, "_")
  );
  if (isValidUsernameFormat(fromEmail)) return fromEmail;

  return `user${Date.now().toString().slice(-8)}`;
}

/** Assign unique usernames to users missing one. */
export async function backfillMissingUsernames() {
  const users = await User.find({
    $or: [{ username: { $exists: false } }, { username: null }, { username: "" }],
  });

  let count = 0;
  for (const user of users) {
    let base = slugFromName(user.name, user.email);
    let candidate = base;
    let n = 1;
    while (await User.findOne({ username: candidate, _id: { $ne: user._id } })) {
      const suffix = String(n++);
      candidate = `${base.slice(0, Math.max(3, 20 - suffix.length))}${suffix}`;
    }
    user.username = candidate;
    await user.save();
    count += 1;
  }
  return count;
}
