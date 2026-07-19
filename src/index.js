import "dotenv/config";
import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "path";
import { fileURLToPath } from "url";
import mongoSanitize from "./middleware/mongoSanitize.js";
import { createServer } from "http";
import { Server } from "socket.io";
import connectDB from "./config/db.js";
import errorHandler from "./middleware/errorHandler.js";
import healthRoutes from "./routes/health.routes.js";
import authRoutes from "./routes/auth.routes.js";
import postRoutes from "./routes/post.routes.js";
import userRoutes from "./routes/user.routes.js";
import networkRoutes from "./routes/network.routes.js";
import jobRoutes from "./routes/job.routes.js";
import messageRoutes from "./routes/message.routes.js";
import { feedRoutes, notificationRouter } from "./routes/feed.routes.js";
import savedRoutes from "./routes/saved.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import { initMessageSocket } from "./sockets/message.socket.js";
import { authLimiter, apiLimiter } from "./middleware/rateLimiter.js";
import { corsOriginCallback, getAllowedOrigins } from "./utils/corsOrigins.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const httpServer = createServer(app);

const io = new Server(httpServer, {
  cors: {
    origin: getAllowedOrigins(),
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
  },
});

// Make io accessible in routes/controllers
app.set("io", io);

// Middleware
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use("/uploads", express.static(path.join(__dirname, "../uploads")));
app.use(
  cors({
    origin: corsOriginCallback,
    credentials: true,
  })
);
app.use(morgan("dev"));
app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true }));
app.use(mongoSanitize);

// Rate limiting
app.use("/api", apiLimiter);
app.use("/api/auth", authLimiter);

// Routes
app.use("/api/health", healthRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/posts", postRoutes);
app.use("/api/users", userRoutes);
app.use("/api/network", networkRoutes);
app.use("/api/jobs", jobRoutes);
app.use("/api/conversations", messageRoutes);
app.use("/api/feed", feedRoutes);
app.use("/api/notifications", notificationRouter);
app.use("/api/saved", savedRoutes);
app.use("/api/admin", adminRoutes);

// Socket.io
initMessageSocket(io);

// 404 handler
app.use((req, res) => {
  res.status(404).json({ success: false, message: "Route not found" });
});

// Global error handler
app.use(errorHandler);

const PORT = process.env.PORT || 5000;

const startServer = async () => {
  try {
    await connectDB();

    httpServer.on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.error(
          `Port ${PORT} is already in use. Stop the other server (Ctrl+C) and run npm run dev again.`
        );
        process.exit(1);
      }
      throw err;
    });

    // Bind to 0.0.0.0 so Render can route external traffic to the service.
    httpServer.listen(PORT, "0.0.0.0", () => {
      console.log(`Server running on port ${PORT}`);
      if (process.env.SMTP_USER?.trim() && process.env.SMTP_PASS?.trim()) {
        console.log(`Email: SMTP ready (${process.env.SMTP_USER.trim()})`);
      } else if (process.env.RESEND_API_KEY?.trim()) {
        console.log("Email: Resend ready");
      } else {
        console.warn(
          "Email: NOT configured — set SMTP_USER and SMTP_PASS (Gmail App Password) in backend/.env"
        );
      }
    });
  } catch (error) {
    console.error("Failed to start server:", error);
    process.exit(1);
  }
};

process.on("unhandledRejection", (reason) => {
  console.error("Unhandled promise rejection:", reason);
});

startServer();

export { io };
