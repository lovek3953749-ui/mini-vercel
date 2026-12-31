import mongoose from "mongoose";
import { Queue } from "bullmq";
import { Redis } from "ioredis";

await mongoose.connect("mongodb://127.0.0.1:27017/minivercel");

export const Project = mongoose.model("Project", new mongoose.Schema(
  { name: { type: String, required: true }, repoUrl: { type: String, required: true } },
  { timestamps: true }
));
export const Deployment = mongoose.model("Deployment", new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    status: String, logs: { type: String, default: "" }, url: String, dist: String,
  },
  { timestamps: true }
));

export const connection = new Redis({
  host: "127.0.0.1",
  port: 6379,
  maxRetriesPerRequest: null,
});
export const buildQueue = new Queue("builds", { connection });
export { mongoose };