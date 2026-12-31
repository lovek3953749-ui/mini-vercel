import express from "express";
import { Project, Deployment, mongoose, buildQueue } from "./shared.mjs";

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

  const dep = await Deployment.create({ projectId: project._id, status: "queued" });
  await buildQueue.add("build", { deploymentId: dep.id, repoUrl: project.repoUrl });
  res.status(202).json({ id: dep.id, status: dep.status });
});

app.get("/deployments/:id", async (req, res) => {
  const dep = await find(Deployment, req.params.id);
  if (!dep) return res.status(404).json({ error: "Nahi mila" });
  res.json(dep);
});

app.listen(4000, "127.0.0.1", () => console.log("API: http://localhost:4000"));