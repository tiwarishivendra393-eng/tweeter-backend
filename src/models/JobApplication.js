import mongoose from "mongoose";

const jobApplicationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    job: { type: mongoose.Schema.Types.ObjectId, ref: "Job", required: true },
    status: {
      type: String,
      enum: ["applied", "reviewing", "rejected", "accepted"],
      default: "applied",
    },
  },
  { timestamps: true }
);

jobApplicationSchema.index({ user: 1, job: 1 }, { unique: true });

const JobApplication = mongoose.model("JobApplication", jobApplicationSchema);
export default JobApplication;
