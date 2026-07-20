/**
 * Resolve allowed browser origins for CORS / Socket.io.
 * CLIENT_URL may be a single URL or comma-separated list.
 * In development, private LAN origins (phone on same Wi‑Fi) are also allowed.
 */

function isPrivateLanOrigin(origin) {
  try {
    const { protocol, hostname, port } = new URL(origin);
    if (protocol !== "http:" && protocol !== "https:") return false;
    // Vite default + common alt ports
    const p = port || (protocol === "https:" ? "443" : "80");
    if (!["5173", "4173", "3000", "80", "443"].includes(p)) return false;

    // 10.x.x.x, 192.168.x.x, 172.16–31.x.x
    if (/^10\.\d{1,3}\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
    if (/^192\.168\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
    if (/^172\.(1[6-9]|2\d|3[0-1])\.\d{1,3}\.\d{1,3}$/.test(hostname)) return true;
    return false;
  } catch {
    return false;
  }
}

export function getAllowedOrigins() {
  const fromEnv = (process.env.CLIENT_URL || "")
    .split(",")
    .map((s) => s.trim().replace(/\/$/, ""))
    .filter(Boolean);

  const defaults = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
  ];

  return [...new Set([...fromEnv, ...defaults])];
}

export function corsOriginCallback(origin, callback) {
  const allowed = getAllowedOrigins();
  // Allow non-browser tools (no Origin header) and listed frontends
  if (!origin || allowed.includes(origin)) {
    callback(null, true);
    return;
  }
  // Phone / tablet on the same Wi‑Fi during local development
  if (process.env.NODE_ENV !== "production" && isPrivateLanOrigin(origin)) {
    callback(null, true);
    return;
  }
  callback(null, false);
}
