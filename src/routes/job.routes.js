import { Router } from "express";
import { protect } from "../middleware/auth.js";
import {
  getJobs,
  createJob,
  getMyJobs,
  getReceivedApplications,
  updateReceivedApplication,
  applyToJob,
  getAppliedJobs,
} from "../controllers/job.controller.js";

const router = Router();

router.get("/", protect, getJobs);
router.get("/applied", protect, getAppliedJobs);
router.get("/mine", protect, getMyJobs);
router.get("/received-applications", protect, getReceivedApplications);
router.post("/", protect, createJob);
router.patch("/applications/:applicationId", protect, updateReceivedApplication);
router.post("/:id/apply", protect, applyToJob);

export default router;
