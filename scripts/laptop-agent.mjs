#!/usr/bin/env node
/**
 * NEXORA AI — Lightweight Laptop Companion Agent
 * Polls /api/v1/device-commands for LAPTOP commands and executes ONLY safe allowlisted actions.
 *
 * Usage:
 *   node scripts/laptop-agent.mjs --url http://localhost:3000 --cookie "nexora_session=..."
 */

import os from "node:os";
import { execFile } from "node:child_process";

const args = process.argv.slice(2);
const getArg = (flag, fallback) => {
  const idx = args.indexOf(flag);
  return idx !== -1 && args[idx + 1] ? args[idx + 1] : fallback;
};

const baseUrl = getArg("--url", "http://localhost:3000").replace(/\/$/, "");
const cookie = getArg("--cookie", process.env.NEXORA_SESSION_COOKIE || "");

if (!cookie) {
  console.error("Provide --cookie \"nexora_session=<token>\" or set NEXORA_SESSION_COOKIE.");
  process.exit(1);
}

function runSafe(cmd, cmdArgs) {
  return new Promise((resolve, reject) => {
    execFile(cmd, cmdArgs, (err) => (err ? reject(err) : resolve()));
  });
}

async function handleCommand(cmd) {
  let status = "COMPLETED";
  let result = "Handled by laptop companion";

  try {
    if (cmd.action === "SYSTEM_STATUS") {
      const freeMb = Math.round(os.freemem() / 1024 / 1024);
      const totalMb = Math.round(os.totalmem() / 1024 / 1024);
      result = `${os.hostname()} (${os.platform()}) • RAM free ${freeMb}/${totalMb} MB • CPUs: ${os.cpus().length}`;
    } else if (cmd.action === "OPEN_URL" && /^https?:\/\//i.test(cmd.payload)) {
      if (process.platform === "win32") await runSafe("cmd", ["/c", "start", "", cmd.payload]);
      else if (process.platform === "darwin") await runSafe("open", [cmd.payload]);
      else await runSafe("xdg-open", [cmd.payload]);
      result = `Opened URL on laptop: ${cmd.payload}`;
    } else if (cmd.action === "LOCK_SCREEN") {
      if (process.platform === "win32") {
        await runSafe("rundll32.exe", ["user32.dll,LockWorkStation"]);
        result = "Windows workstation locked";
      } else {
        result = "Lock screen supported on Windows via rundll32.exe";
      }
    } else {
      result = `Acknowledged ${cmd.action}: ${cmd.payload}`;
    }
  } catch (err) {
    status = "FAILED";
    result = err instanceof Error ? err.message : "Failed";
  }

  await fetch(`${baseUrl}/api/v1/device-commands`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json", Cookie: cookie },
    body: JSON.stringify({ id: cmd.id, status, result }),
  });
}

console.log(`NEXORA Laptop Companion listening on ${baseUrl}...`);
setInterval(async () => {
  try {
    const res = await fetch(`${baseUrl}/api/v1/device-commands?target=LAPTOP`, {
      headers: { Cookie: cookie },
    });
    const json = await res.json();
    const pending = (json.data?.commands || []).filter((c) => c.status === "PENDING");
    for (const cmd of pending) {
      await handleCommand(cmd);
    }
  } catch {
    // Retry next interval
  }
}, 4000);
