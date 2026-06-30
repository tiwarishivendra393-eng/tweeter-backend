import "dotenv/config";
import mongoose from "mongoose";
import User from "../models/User.js";

const query = process.argv[2]?.trim();

if (!query) {
  console.error("Usage: npm run make-admin -- <email@example.com>");
  console.error("   or: npm run make-admin -- \"partial name\"");
  process.exit(1);
}

const run = async () => {
  await mongoose.connect(process.env.MONGO_URI);

  let user;
  if (query.includes("@")) {
    user = await User.findOne({ email: query.toLowerCase() });
  } else {
    user = await User.findOne({ name: { $regex: query, $options: "i" } });
  }

  if (!user) {
    console.error(`No user found matching: ${query}`);
    process.exit(1);
  }

  user.role = "admin";
  await user.save();
  console.log(`Promoted to admin: ${user.name} (${user.email})`);
  console.log("Refresh the page or sign out and back in to see the Admin panel.");
  await mongoose.disconnect();
};

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
