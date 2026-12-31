import express from "express";
import mongoose from "mongoose";
import { spawn } from "node:child_process";

await mongoose.connect("mongodb://127.0.0.1:27017/minivercel");

const Project = mongoose.model("Project", new mongoose.Schema(
  { name: { type: String, required: true }, repoUrl: { type: String, required: true } },
  { timestamps: true }
));
const Deployment = mongoose.model("Deployment", new mongoose.Schema(
  {
    projectId: { type: mongoose.Schema.Types.ObjectId, ref: "Project" },
    status: String, logs: { type: String, default: "" }, url: String, dist: String,
  },
  { timestamps: true }
));

// Server restart par adhoore builds ko failed karo
await Deployment.updateMany({ status: "building" }, { status: "failed" });

const app = express();
app.use(express.json());

const find = (Model, id) => (mongoose.isValidObjectId(id) ? Model.findById(id) : null);

// Subdomain: us deployment ki site dikhao
app.use(async (req, res, next) => {
  const [id, host] = req.hostname.split(".");
  if (host !== "localhost") return next();
  const dep = await find(Deployment, id);
  if (!dep?.dist) return res.status(404).send("Site nahi mili");
  express.static(dep.dist)(req, res, next);
});

app.post("/projects", async (req, res) => {
  const { name, repoUrl } = req.body ?? {};
  if (!name || !repoUrl) return res.status(400).json({ error: "name aur repoUrl bhejo" });
  res.status(201).json(await Project.create({ name, repoUrl }));
});

app.get("/projects", async (req, res) => res.json(await Project.find()));

app.post("/projects/:id/deploy", async (req, res) => {
  const project = await find(Project, req.params.id);
  if (!project) return res.status(404).json({ error: "Project nahi mila" });

  const dep = await Deployment.create({ projectId: project._id, status: "building" });
  const child = spawn("node", ["worker/build.mjs", project.repoUrl], {
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
  let logs = "";
  const addLog = (data) => (logs += data);
  child.stdout.on("data", addLog);
  child.stderr.on("data", addLog);
  child.on("close", async (code) => {
    const ok = code === 0;
    await Deployment.findByIdAndUpdate(dep._id, {
      logs,
      status: ok ? "ready" : "failed",
      dist: ok ? logs.match(/npx serve -s "(.+)"/)?.[1] : undefined,
      url: ok ? `http://${dep.id}.localhost:4000` : undefined,
    });
  });

  res.status(202).json({ id: dep.id, status: dep.status });
});

app.get("/deployments/:id", async (req, res) => {
  const dep = await find(Deployment, req.params.id);
  if (!dep) return res.status(404).json({ error: "Nahi mila" });
  res.json(dep);
});

app.listen(4000, "127.0.0.1", () => console.log("API: http://localhost:4000"));