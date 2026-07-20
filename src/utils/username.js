const USERNAME_REGEX = /^[a-z0-9_]{3,20}$/;

export function normalizeUsername(value) {
  return String(value || "")
    .trim()
    .toLowerCase()
    .replace(/^@+/, "");
}

export function isValidUsernameFormat(username) {
  return USERNAME_REGEX.test(username);
}

export const USERNAME_RULES_MESSAGE =
  "Username must be 3–20 characters: lowercase letters, numbers, and underscores only";
