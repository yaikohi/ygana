import { spawn } from "node:child_process";
import { existsSync, lstatSync, readFileSync, readlinkSync } from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MarionetteClient } from "./marionette.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const extensionDir = path.join(repoRoot, ".output", "firefox-mv3");
const extensionId = "ygana@ygana.local";
const firefoxBinary = process.env.FIREFOX || "firefox";
const marionettePort = 2828;

function parseProfilesIni(baseDir) {
  const text = readFileSync(path.join(baseDir, "profiles.ini"), "utf8");
  const profiles = [];
  let current = null;
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#") || line.startsWith(";")) continue;
    const section = /^\[(.+)\]$/.exec(line);
    if (section) {
      current = section[1].startsWith("Profile") ? { section: section[1] } : null;
      if (current) profiles.push(current);
      continue;
    }
    if (!current) continue;
    const eq = line.indexOf("=");
    if (eq === -1) continue;
    current[line.slice(0, eq)] = line.slice(eq + 1);
  }
  const selected = profiles.find((profile) => profile.Default === "1") ?? profiles[0];
  if (!selected?.Path) {
    throw new Error(`No Firefox profile found in ${path.join(baseDir, "profiles.ini")}`);
  }
  return selected.IsRelative === "1"
    ? path.join(baseDir, selected.Path)
    : selected.Path;
}

function isProfileRunning(profileDir) {
  try {
    const lockPath = path.join(profileDir, "lock");
    if (!lstatSync(lockPath).isSymbolicLink()) return false;
    const match = /(\d+)$/.exec(readlinkSync(lockPath));
    if (!match) return false;
    process.kill(Number(match[1]), 0);
    return true;
  } catch {
    return false;
  }
}

function resolveProfile() {
  const explicit = process.env.FIREFOX_PROFILE;
  if (explicit) {
    const expanded = explicit.startsWith("~")
      ? path.join(os.homedir(), explicit.slice(1))
      : explicit;
    return path.resolve(expanded);
  }
  return parseProfilesIni(path.join(os.homedir(), ".mozilla", "firefox"));
}

async function assertPortFree(port) {
  await new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", (error) => {
      if (error.code === "EADDRINUSE") {
        reject(
          new Error(
            `Marionette port ${port} is already in use. Close other Firefox or debugging processes and retry.`,
          ),
        );
        return;
      }
      reject(error);
    });
    server.listen(port, "127.0.0.1", () => server.close(() => resolve()));
  });
}

function launchFirefox(profileDir) {
  let spawnError = null;
  let exitInfo = null;
  const child = spawn(
    firefoxBinary,
    ["--marionette", "--profile", profileDir, "--no-remote", "--new-instance"],
    {
      cwd: repoRoot,
      stdio: "ignore",
      detached: true,
    },
  );
  child.once("error", (error) => {
    spawnError = error;
  });
  child.once("exit", (code, signal) => {
    exitInfo = { code, signal };
  });
  const checkEarly = () => {
    if (spawnError) {
      return `Could not start Firefox (${firefoxBinary}): ${spawnError.message}. Install Firefox or set FIREFOX.`;
    }
    if (exitInfo) {
      return `Firefox exited before Marionette connected (status ${exitInfo.code ?? exitInfo.signal}).`;
    }
    return null;
  };
  return { child, checkEarly };
}

function stopFirefox(child) {
  if (!child?.pid) return;
  try {
    process.kill(-child.pid, "SIGTERM");
  } catch {
    try {
      child.kill("SIGTERM");
    } catch {}
  }
}

async function main() {
  const profileDir = resolveProfile();
  if (!existsSync(profileDir)) {
    throw new Error(`Firefox profile not found: ${profileDir}`);
  }
  if (!existsSync(path.join(extensionDir, "manifest.json"))) {
    throw new Error("Extension build not found. Run task build first.");
  }
  if (isProfileRunning(profileDir)) {
    throw new Error(
      `Firefox is already using ${profileDir}. Close Firefox and rerun task install, or use task dev for an isolated browser.`,
    );
  }
  await assertPortFree(marionettePort);

  const { child, checkEarly } = launchFirefox(profileDir);
  let client;
  try {
    client = await MarionetteClient.connect(marionettePort, {
      checkEarly,
      timeout: 30000,
    });
    await client.request("WebDriver:NewSession", { capabilities: {} });
    const installed = await client.request("Addon:Install", {
      path: extensionDir,
      temporary: true,
    });
    const installedId = typeof installed === "string" ? installed : installed?.value;
    if (installedId !== extensionId) {
      throw new Error(`Unexpected installed add-on id: ${String(installedId)}`);
    }
  } catch (error) {
    client?.close();
    stopFirefox(child);
    throw error;
  }

  client.close();
  child.unref();
  console.log(
    `Installed Ygana temporarily in Firefox (profile ${profileDir}). The add-on stays active until Firefox exits.`,
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
});
