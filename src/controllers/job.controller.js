import Job from "../models/Job.js";
import JobApplication from "../models/JobApplication.js";
import ApiError from "../utils/ApiError.js";
import createNotification from "../utils/createNotification.js";
import {
  applicationStatusMessage,
  applicationToJSON,
} from "../utils/jobApplication.js";

export const getJobs = async (req, res, next) => {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 10;
    const skip = (page - 1) * limit;

    const [jobs, total] = await Promise.all([
      Job.find().sort({ createdAt: -1 }).skip(skip).limit(limit),
      Job.countDocuments(),
    ]);

    res.json({
      success: true,
      message: "Jobs fetched",
      data: {
        jobs: jobs.map((j) => j.toPublicJSON()),
        pagination: { page, limit, total, pages: Math.ceil(total / limit) },
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createJob = async (req, res, next) => {
  try {
    const { title, company, companyLogo, location, type, description, salary } =
      req.body;

    if (!title || !company) {
      throw new ApiError(400, "Title and company are required");
    }

    const job = await Job.create({
      title,
      company,
      companyLogo: companyLogo || "",
      location: location || "",
      type: type || "Full-time",
      description: description || "",
      salary: salary || "",
      postedBy: req.user._id,
    });

    res.status(201).json({
      success: true,
      message: "Job posted",
      data: { job: job.toPublicJSON() },
    });
  } catch (error) {
    next(error);
  }
};

export const getMyJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ postedBy: req.user._id }).sort({
      createdAt: -1,
    });

    res.json({
      success: true,
      message: "Your jobs fetched",
      data: { jobs: jobs.map((j) => j.toPublicJSON()) },
    });
  } catch (error) {
    next(error);
  }
};

export const getReceivedApplications = async (req, res, next) => {
  try {
    const myJobs = await Job.find({ postedBy: req.user._id }).select("_id");
    const jobIds = myJobs.map((j) => j._id);

    const applications = await JobApplication.find({ job: { $in: jobIds } })
      .populate("user", "name email avatar")
      .populate("job", "title company postedBy")
      .sort({ createdAt: -1 });

    res.json({
      success: true,
      message: "Received applications fetched",
      data: {
        applications: applications.map(applicationToJSON),
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateReceivedApplication = async (req, res, next) => {
  try {
    const application = await JobApplication.findById(req.params.applicationId);
    if (!application) throw new ApiError(404, "Application not found");

    const job = await Job.findById(application.job);
    if (!job) throw new ApiError(404, "Job not found");

    if (job.postedBy?.toString() !== req.user._id.toString()) {
      throw new ApiError(403, "You can only update applications for jobs you posted");
    }

    const previousStatus = application.status;

    if (req.body.status !== undefined) {
      application.status = req.body.status;
    }

    await application.save();
    await application.populate("user", "name email avatar");
    await application.populate("job", "title company postedBy");

    if (
      req.body.status !== undefined &&
      previousStatus !== application.status &&
      application.user
    ) {
      await createNotification({
        recipient: application.user._id,
        type: "job",
        message: applicationStatusMessage(application.status, application.job),
        io: req.app.get("io"),
      });
    }

    res.json({
      success: true,
      message: "Application updated",
      data: { application: applicationToJSON(application) },
    });
  } catch (error) {
    next(error);
  }
};

export const applyToJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.id);
    if (!job) throw new ApiError(404, "Job not found");

    if (job.postedBy?.toString() === req.user._id.toString()) {
      throw new ApiError(400, "Cannot apply to your own job");
    }

    const existing = await JobApplication.findOne({
      user: req.user._id,
      job: job._id,
    });

    if (existing) {
      throw new ApiError(400, "Already applied to this job");
    }

    const application = await JobApplication.create({
      user: req.user._id,
      job: job._id,
    });

    if (job.postedBy) {
      await createNotification({
        recipient: job.postedBy,
        type: "job",
        message: `${req.user.name} applied to your job: ${job.title}`,
        relatedUser: req.user._id,
        io: req.app.get("io"),
      });
    }

    res.status(201).json({
      success: true,
      message: "Application submitted",
      data: { application },
    });
  } catch (error) {
    next(error);
  }
};

export const getAppliedJobs = async (req, res, next) => {
  try {
    const applications = await JobApplication.find({
      user: req.user._id,
    }).populate("job");

    res.json({
      success: true,
      message: "Applied jobs fetched",
      data: {
        applications: applications.map((a) => ({
          id: a._id.toString(),
          job: a.job.toPublicJSON(),
          status: a.status,
          appliedAt: a.createdAt,
        })),
      },
    });
  } catch (error) {
    next(error);
  }
};
