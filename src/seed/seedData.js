import "dotenv/config";
import mongoose from "mongoose";
import { readFileSync } from "fs";
import { fileURLToPath } from "url";
import { dirname, join } from "path";
import User from "../models/User.js";
import Post from "../models/Post.js";
import Job from "../models/Job.js";
import Conversation from "../models/Conversation.js";
import Message from "../models/Message.js";
import Trending from "../models/Trending.js";
import News from "../models/News.js";
import Notification from "../models/Notification.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

const loadJson = (filename) => {
  const path = join(__dirname, "../../../frontend/src/data", filename);
  return JSON.parse(readFileSync(path, "utf-8"));
};

const emailMap = {
  u1: "sarah.johnson@email.com",
  u2: "michael.chen@email.com",
  u3: "emily.rodriguez@email.com",
  u4: "david.kim@email.com",
  u5: "lisa.thompson@email.com",
  u6: "james.wilson@email.com",
};

const seedAdmin = async () => {
  const adminEmail = "admin@gmail.com";
  const adminPassword = "12345678s";

  const existing = await User.findOne({ email: adminEmail }).select("+password");

  if (existing) {
    existing.role = "admin";
    existing.password = adminPassword;
    existing.name = existing.name || "Admin User";
    existing.headline = existing.headline || "Platform Administrator";
    await existing.save();
    console.log("Updated admin user:", adminEmail);
  } else {
    await User.create({
      name: "Admin User",
      email: adminEmail,
      password: adminPassword,
      headline: "Platform Administrator",
      role: "admin",
    });
    console.log("Seeded admin user:", adminEmail);
  }

  const legacyAdmin = await User.findOne({ email: "admin@linkedin.com" });
  if (legacyAdmin?.role === "admin") {
    legacyAdmin.role = "user";
    await legacyAdmin.save();
    console.log("Demoted legacy admin@linkedin.com to regular user");
  }
};

const seedUsers = async () => {
  const users = loadJson("users.json");
  const defaultPassword = "password123";

  for (const u of users) {
    const existing = await User.findOne({ legacyId: u.id });
    if (existing) continue;

    await User.create({
      legacyId: u.id,
      name: u.name,
      email: emailMap[u.id] || `${u.name.toLowerCase().replace(/\s/g, ".")}@email.com`,
      password: defaultPassword,
      headline: u.headline,
      avatar: u.avatar,
      coverPhoto: u.coverPhoto,
      location: u.location,
      profileViews: u.profileViews,
      about: u.about,
      experience: u.experience,
      education: u.education,
      skills: u.skills,
    });
    console.log(`Seeded user: ${u.name}`);
  }
};

const seedPosts = async () => {
  const posts = loadJson("posts.json");

  for (const p of posts) {
    const existing = await Post.findOne({ legacyId: p.id });
    if (existing) continue;

    const author = await User.findOne({ legacyId: p.authorId });
    if (!author) continue;

    await Post.create({
      legacyId: p.id,
      author: author._id,
      content: p.content,
      image: p.image,
      shares: p.shares,
      createdAt: new Date(p.timestamp),
      updatedAt: new Date(p.timestamp),
    });
    console.log(`Seeded post: ${p.id}`);
  }
};

const seedJobs = async () => {
  const jobs = loadJson("jobs.json");
  const admin = await User.findOne({ email: "admin@gmail.com" });

  for (const j of jobs) {
    const existing = await Job.findOne({ legacyId: j.id });
    if (existing) continue;

    await Job.create({
      legacyId: j.id,
      title: j.title,
      company: j.company,
      companyLogo: j.companyLogo,
      location: j.location,
      type: j.type,
      description: j.description,
      salary: j.salary,
      postedBy: admin?._id || null,
      createdAt: new Date(j.postedDate),
      updatedAt: new Date(j.postedDate),
    });
    console.log(`Seeded job: ${j.title}`);
  }

  if (admin) {
    const result = await Job.updateMany(
      { postedBy: null },
      { $set: { postedBy: admin._id } }
    );
    if (result.modifiedCount > 0) {
      console.log(`Assigned admin as poster for ${result.modifiedCount} legacy jobs`);
    }
  }
};

const seedConversations = async () => {
  const conversations = loadJson("conversations.json");
  const sarah = await User.findOne({ legacyId: "u1" });
  if (!sarah) return;

  for (const c of conversations) {
    const existing = await Conversation.findOne({ legacyId: c.id });
    if (existing) continue;

    const participant = await User.findOne({ legacyId: c.participantId });
    if (!participant) continue;

    const conversation = await Conversation.create({
      legacyId: c.id,
      participants: [sarah._id, participant._id],
      lastMessage: c.lastMessage,
      lastMessageAt: new Date(c.lastMessageTime),
    });

    for (const msg of c.messages) {
      const sender = await User.findOne({ legacyId: msg.senderId });
      if (!sender) continue;

      await Message.create({
        conversation: conversation._id,
        sender: sender._id,
        text: msg.text,
        createdAt: new Date(msg.timestamp),
        updatedAt: new Date(msg.timestamp),
      });
    }
    console.log(`Seeded conversation: ${c.id}`);
  }
};

const seedTrendingAndNews = async () => {
  const trending = loadJson("trending.json");
  const news = loadJson("news.json");

  for (const t of trending) {
    const existing = await Trending.findOne({ legacyId: t.id });
    if (existing) continue;
    await Trending.create({ legacyId: t.id, topic: t.topic, posts: t.posts });
    console.log(`Seeded trending: ${t.topic}`);
  }

  for (const n of news) {
    const existing = await News.findOne({ legacyId: n.id });
    if (existing) {
      if (n.url && !existing.url) {
        existing.url = n.url;
        await existing.save();
      }
      continue;
    }
    await News.create({
      legacyId: n.id,
      title: n.title,
      source: n.source,
      time: n.time,
      readers: n.readers,
      url: n.url || "",
    });
    console.log(`Seeded news: ${n.title}`);
  }
};

const seedNotifications = async () => {
  const sarah = await User.findOne({ legacyId: "u1" });
  const michael = await User.findOne({ legacyId: "u2" });
  if (!sarah) return;

  const notifications = [
    { type: "connection", message: "Michael Chen sent you a connection request", relatedUser: michael?._id },
    { type: "like", message: "Emily Rodriguez liked your post", relatedUser: null },
    { type: "message", message: "You have a new message from David Kim", relatedUser: null },
  ];

  for (const n of notifications) {
    const exists = await Notification.findOne({
      recipient: sarah._id,
      message: n.message,
    });
    if (exists) continue;

    await Notification.create({
      recipient: sarah._id,
      type: n.type,
      message: n.message,
      relatedUser: n.relatedUser,
    });
  }
  console.log("Seeded notifications for Sarah");
};

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log("Connected to MongoDB for seeding");

    await seedUsers();
    await seedAdmin();
    await seedPosts();
    await seedJobs();
    await seedConversations();
    await seedTrendingAndNews();
    await seedNotifications();

    console.log("Seed completed successfully");
    process.exit(0);
  } catch (error) {
    console.error("Seed failed:", error.message);
    process.exit(1);
  }
};

seed();
