import User from "../models/User.js";
import Post from "../models/Post.js";
import Job from "../models/Job.js";
import ApiError from "../utils/ApiError.js";

export const getSavedItems = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id)
      .populate({
        path: "savedPosts",
        populate: [
          { path: "author", select: "name username headline avatar" },
          { path: "comments.user", select: "name username avatar" },
        ],
      })
      .populate("savedJobs");

    const posts = (user.savedPosts || [])
      .filter(Boolean)
      .map((p) => p.toPublicJSON(req.user._id));
    const jobs = (user.savedJobs || [])
      .filter(Boolean)
      .map((j) => j.toPublicJSON());

    res.json({
      success: true,
      message: "Saved items fetched",
      data: { posts, jobs },
    });
  } catch (error) {
    next(error);
  }
};

export const toggleSavedPost = async (req, res, next) => {
  try {
    const post = await Post.findById(req.params.postId);
    if (!post) throw new ApiError(404, "Post not found");

    const user = await User.findById(req.user._id);
    const index = user.savedPosts.findIndex(
      (id) => id.toString() === post._id.toString()
    );

    let saved;
    if (index >= 0) {
      user.savedPosts.splice(index, 1);
      saved = false;
    } else {
      user.savedPosts.push(post._id);
      saved = true;
    }

    await user.save();

    res.json({
      success: true,
      message: saved ? "Post saved" : "Post unsaved",
      data: { saved },
    });
  } catch (error) {
    next(error);
  }
};

export const toggleSavedJob = async (req, res, next) => {
  try {
    const job = await Job.findById(req.params.jobId);
    if (!job) throw new ApiError(404, "Job not found");

    const user = await User.findById(req.user._id);
    const index = user.savedJobs.findIndex(
      (id) => id.toString() === job._id.toString()
    );

    let saved;
    if (index >= 0) {
      user.savedJobs.splice(index, 1);
      saved = false;
    } else {
      user.savedJobs.push(job._id);
      saved = true;
    }

    await user.save();

    res.json({
      success: true,
      message: saved ? "Job saved" : "Job unsaved",
      data: { saved },
    });
  } catch (error) {
    next(error);
  }
};
