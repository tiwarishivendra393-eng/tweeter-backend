import mongoose from "mongoose";

const newsSchema = new mongoose.Schema(
  {
    legacyId: { type: String, unique: true, sparse: true },
    title: { type: String, required: true },
    source: { type: String, default: "" },
    time: { type: String, default: "" },
    readers: { type: Number, default: 0 },
    url: { type: String, default: "" },
  },
  { timestamps: true }
);

const News = mongoose.model("News", newsSchema);
export default News;
