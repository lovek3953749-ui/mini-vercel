import { spawn } from "node:child_process";
import { existsSync, mkdirSync } from "node:fs";
import path from "node:path";

// 1. Terminal se repo link lo aur check karo
const repoUrl = process.argv[2];
if (!/^https:\/\/github\.com\/[\w.-]+\/[\w.-]+$/.test(repoUrl ?? "")) {
  console.error("Use: node worker/build.mjs https://github.com/user/repo");
  process.exit(1);
}

// 2. Har build ke liye alag folder
mkdirSync("builds", { recursive: true });
const dir = path.resolve("builds", Date.now().toString());

// 3. Command chalao aur uske logs live dikhao
function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: "inherit" });
    child.on("error", reject);
    child.on("close", (code) =>
      code === 0 ? resolve() : reject(new Error(`${cmd} fail hua (code ${code})`))
    );
  });
}

// 4. Clone -> Docker mein build -> check
try {
  console.log("STATUS: building");
  await run("git", ["clone", "--depth", "1", repoUrl, dir]);
  await run("docker", [
    "run", "--rm", "--memory", "1g", "--cpus", "1",
    "-v", `${dir}:/app`, "-v", "/app/node_modules", "-w", "/app",
    "node:24", "sh", "-c", "npm ci && npm run build",
  ]);
  if (!existsSync(path.join(dir, "dist", "index.html"))) {
    throw new Error("dist/index.html nahi bani");
  }
  console.log("STATUS: ready");
  console.log(`Site chalao: npx serve -s "${dir}/dist"`);
} catch (err) {
  console.error("STATUS: failed -", err.message);
  process.exitCode = 1;
}