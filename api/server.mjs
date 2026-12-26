import express from "express";
import { spawn } from "node:child_process";

const app = express();
app.use(express.json());
const deployments = new Map();   // abhi ke liye database

// Subdomain wali request: us build ki website dikhao
app.use((req, res, next) => {
  const [id, host] = req.hostname.split(".");
  if (host !== "localhost") return next();
  const dep = deployments.get(id);
  if (!dep?.dist) return res.status(404).send("Site nahi mili");
  express.static(dep.dist)(req, res, next);
});

// Naya deployment shuru karo
app.post("/deployments", (req, res) => {
  const repoUrl = req.body?.repoUrl;
  if (!repoUrl) return res.status(400).json({ error: "repoUrl bhejo" });

  const id = Date.now().toString();
  const dep = { id, repoUrl, status: "building", logs: "", url: null };
  deployments.set(id, dep);

  // Aapka worker script alag process mein chalega
  const child = spawn("node", ["worker/build.mjs", repoUrl], {
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
  const addLog = (data) => (dep.logs += data);
  child.stdout.on("data", addLog);
  child.stderr.on("data", addLog);
  child.on("close", (code) => {
    dep.dist = dep.logs.match(/npx serve -s "(.+)"/)?.[1];
    dep.status = code === 0 ? "ready" : "failed";
    if (code === 0) dep.url = `http://${id}.localhost:4000`;
  });

  res.status(202).json({ id, status: dep.status });
});

// Status aur logs dekho
app.get("/deployments/:id", (req, res) => {
  const dep = deployments.get(req.params.id);
  if (!dep) return res.status(404).json({ error: "Nahi mila" });
  res.json(dep);
});

// Sirf aapke laptop se access ho
app.listen(4000, "127.0.0.1", () => console.log("API: http://localhost:4000"));