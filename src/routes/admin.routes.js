import { Router } from "express";
import { protect, adminOnly } from "../middleware/auth.js";
import {
  getStats,
  listUsers,
  getUser,
  createUser,
  updateUser,
  deleteUser,
  listPosts,
  getPost,
  createPost,
  updatePost,
  deletePost,
  listJobs,
  getJob,
  createJob,
  updateJob,
  deleteJob,
  listMessages,
  getMessage,
  createMessage,
  updateMessage,
  deleteMessage,
  listNotifications,
  createNotification,
  updateNotification,
  deleteNotification,
  listNews,
  createNews,
  updateNews,
  deleteNews,
  listTrending,
  createTrending,
  updateTrending,
  deleteTrending,
  listConnections,
  updateConnection,
  deleteConnection,
  listApplications,
  updateApplication,
  deleteApplication,
} from "../controllers/admin.controller.js";

const router = Router();

router.use(protect, adminOnly);

router.get("/stats", getStats);

router.get("/users", listUsers);
router.get("/users/:id", getUser);
router.post("/users", createUser);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);

router.get("/posts", listPosts);
router.get("/posts/:id", getPost);
router.post("/posts", createPost);
router.put("/posts/:id", updatePost);
router.delete("/posts/:id", deletePost);

router.get("/jobs", listJobs);
router.get("/jobs/:id", getJob);
router.post("/jobs", createJob);
router.put("/jobs/:id", updateJob);
router.delete("/jobs/:id", deleteJob);

router.get("/messages", listMessages);
router.get("/messages/:id", getMessage);
router.post("/messages", createMessage);
router.put("/messages/:id", updateMessage);
router.delete("/messages/:id", deleteMessage);

router.get("/notifications", listNotifications);
router.post("/notifications", createNotification);
router.patch("/notifications/:id", updateNotification);
router.delete("/notifications/:id", deleteNotification);

router.get("/news", listNews);
router.post("/news", createNews);
router.put("/news/:id", updateNews);
router.delete("/news/:id", deleteNews);

router.get("/trending", listTrending);
router.post("/trending", createTrending);
router.put("/trending/:id", updateTrending);
router.delete("/trending/:id", deleteTrending);

router.get("/connections", listConnections);
router.patch("/connections/:id", updateConnection);
router.delete("/connections/:id", deleteConnection);

router.get("/applications", listApplications);
router.patch("/applications/:id", updateApplication);
router.delete("/applications/:id", deleteApplication);

export default router;
