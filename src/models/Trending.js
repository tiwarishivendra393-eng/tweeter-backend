import mongoose from "mongoose";

const trendingSchema = new mongoose.Schema(
  {
    legacyId: { type: String, unique: true, sparse: true },
    topic: { type: String, required: true },
    posts: { type: Number, default: 0 },
  },
  { timestamps: true }
);

const Trending = mongoose.model("Trending", trendingSchema);
export default Trending;
