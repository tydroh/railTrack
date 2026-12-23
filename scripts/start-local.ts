import { spawn, spawnSync, type ChildProcess } from "node:child_process";
const children: ChildProcess[] = [];
let ending = false;
function launch(args: string[]) {
  const child = spawn(process.execPath, args, {
    cwd: process.cwd(),
    windowsHide: true,
    stdio: "inherit",
  });
  children.push(child);
  child.on("error", () => console.error("A RailTrack service could not start"));
  return child;
}
function stop() {
  if (ending) return;
  ending = true;

  for (const child of children) {
    if (!child.pid) continue;

    if (process.platform === "win32") {
      spawnSync("taskkill", ["/PID", String(child.pid), "/T", "/F"], {
        windowsHide: true,
        stdio: "ignore",
      });
    } else {
      child.kill("SIGTERM");
    }
  }

  setTimeout(() => process.exit(0), 1000).unref();
}
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
const development = process.argv.includes("--dev");
const runWorkers = !development || process.argv.includes("--workers");
const server = launch([
  "node_modules/next/dist/bin/next",
  development ? "dev" : "start",
  ...(development ? ["--turbopack"] : []),
  "--hostname",
  "localhost",
  "--port",
  process.env.PORT ?? "3000",
]);
server.on("exit", stop);

if (runWorkers) {
  for (const script of [
    "collect-delays.ts",
    "collect-notifications.ts",
    "sync-timetables.ts",
  ]) {
    launch(["node_modules/tsx/dist/cli.mjs", `scripts/${script}`]);
  }
}
