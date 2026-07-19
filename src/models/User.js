import mongoose from "mongoose";
import bcrypt from "bcryptjs";

const experienceSchema = new mongoose.Schema(
  {
    title: String,
    company: String,
    duration: String,
    description: String,
  },
  { _id: false }
);

const educationSchema = new mongoose.Schema(
  {
    school: String,
    degree: String,
    years: String,
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    legacyId: { type: String, unique: true, sparse: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    headline: { type: String, default: "" },
    avatar: { type: String, default: "" },
    coverPhoto: { type: String, default: "" },
    location: { type: String, default: "" },
    profileViews: { type: Number, default: 0 },
    about: { type: String, default: "" },
    experience: [experienceSchema],
    education: [educationSchema],
    skills: [String],
    role: { type: String, enum: ["user", "admin"], default: "user" },
    savedPosts: [{ type: mongoose.Schema.Types.ObjectId, ref: "Post" }],
    savedJobs: [{ type: mongoose.Schema.Types.ObjectId, ref: "Job" }],
    resetPasswordToken: { type: String, select: false },
    resetPasswordExpires: { type: Date, select: false },
    otpHash: { type: String, select: false },
    otpExpires: { type: Date, select: false },
  },
  { timestamps: true }
);

userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  this.password = await bcrypt.hash(this.password, 12);
  next();
});

userSchema.methods.comparePassword = async function (candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

userSchema.methods.toPublicJSON = function () {
  const obj = this.toObject();
  delete obj.password;
  return {
    id: obj._id.toString(),
    legacyId: obj.legacyId,
    name: obj.name,
    email: obj.email,
    headline: obj.headline,
    avatar: obj.avatar,
    coverPhoto: obj.coverPhoto,
    location: obj.location,
    profileViews: obj.profileViews,
    about: obj.about,
    experience: obj.experience,
    education: obj.education,
    skills: obj.skills,
    role: obj.role || "user",
    connections: obj.connections || 0,
    createdAt: obj.createdAt,
    updatedAt: obj.updatedAt,
  };
};

const User = mongoose.model("User", userSchema);
export default User;
