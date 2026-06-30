import User from "../models/User.js";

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
