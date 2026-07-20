/**
 * Default initials avatar URL (same style as signup).
 */
export function defaultAvatarUrl(name) {
  const label = (name && String(name).trim()) || "User";
  return `https://ui-avatars.com/api/?name=${encodeURIComponent(label)}&background=6366f1&color=fff&size=128`;
}

export function ensureAvatar(userLike) {
  if (!userLike) return userLike;
  if (userLike.avatar && String(userLike.avatar).trim()) return userLike;
  userLike.avatar = defaultAvatarUrl(userLike.name);
  return userLike;
}
