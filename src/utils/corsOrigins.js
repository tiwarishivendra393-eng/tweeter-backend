/**
 * Resolve allowed browser origins for CORS / Socket.io.
 * CLIENT_URL may be a single URL or comma-separated list.
 */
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
  callback(null, false);
}
