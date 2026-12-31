import { Worker } from "bullmq";
import { spawn } from "node:child_process";
import { Deployment, connection } from "../api/shared.mjs";

function build(repoUrl) {
  return new Promise((resolve) => {
    let logs = "";
    const child = spawn("node", ["worker/build.mjs", repoUrl], {
      env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
    });
    child.stdout.on("data", (d) => (logs += d));
    child.stderr.on("data", (d) => (logs += d));
    child.on("close", (code) => resolve({ ok: code === 0, logs }));
  });
}

new Worker("builds", async (job) => {
  const { deploymentId, repoUrl } = job.data;
  console.log("Build shuru:", deploymentId);
  await Deployment.findByIdAndUpdate(deploymentId, { status: "building" });

  const { ok, logs } = await build(repoUrl);
  await Deployment.findByIdAndUpdate(deploymentId, {
    logs,
    status: ok ? "ready" : "failed",
    dist: ok ? logs.match(/npx serve -s "(.+)"/)?.[1] : undefined,
    url: ok ? `http://${deploymentId}.localhost:4000` : undefined,
  });
  console.log("Build khatam:", deploymentId, ok ? "ready" : "failed");
}, { connection, concurrency: 1 });

console.log("Worker ready");