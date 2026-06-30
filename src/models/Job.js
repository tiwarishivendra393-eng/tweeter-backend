import mongoose from "mongoose";

const jobSchema = new mongoose.Schema(
  {
    legacyId: { type: String, unique: true, sparse: true },
    title: { type: String, required: true },
    company: { type: String, required: true },
    companyLogo: { type: String, default: "" },
    location: { type: String, default: "" },
    type: { type: String, default: "Full-time" },
    description: { type: String, default: "" },
    salary: { type: String, default: "" },
    postedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

jobSchema.methods.toPublicJSON = function () {
  return {
    id: this._id.toString(),
    title: this.title,
    company: this.company,
    companyLogo: this.companyLogo,
    location: this.location,
    type: this.type,
    description: this.description,
    salary: this.salary,
    postedDate: this.createdAt,
    postedBy: this.postedBy?.toString() || null,
  };
};

const Job = mongoose.model("Job", jobSchema);
export default Job;
