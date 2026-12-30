import { spawn } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const firefoxBinary = process.env.FIREFOX || "firefox";

async function waitForExit(child, timeout) {
  if (child.pid === undefined) return true;
  if (child.exitCode !== null || child.signalCode !== null) return true;
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      child.off("exit", onExit);
      resolve(false);
    }, timeout);
    const onExit = () => {
      clearTimeout(timer);
      resolve(true);
    };
    child.once("exit", onExit);
  });
}

export async function launchFirefox(profileDir, port) {
  const prefs = [
    `user_pref("marionette.port", ${port});`,
    'user_pref("browser.shell.checkDefaultBrowser", false);',
    'user_pref("browser.startup.homepage_override.mstone", "ignore");',
    'user_pref("browser.startup.page", 0);',
    'user_pref("browser.tabs.warnOnClose", false);',
    'user_pref("browser.sessionstore.resume_from_crash", false);',
    'user_pref("datareporting.healthreport.uploadEnabled", false);',
    'user_pref("datareporting.policy.dataSubmissionEnabled", false);',
    'user_pref("toolkit.telemetry.enabled", false);',
    'user_pref("app.update.disabledForTesting", true);',
  ];
  await writeFile(path.join(profileDir, "user.js"), `${prefs.join("\n")}\n`);
  const stderrLines = [];
  let spawnError = null;
  const child = spawn(
    firefoxBinary,
    ["--headless", "--marionette", "--profile", profileDir, "--no-remote", "--new-instance"],
    {
      cwd: repoRoot,
      stdio: ["ignore", "ignore", "pipe"],
      env: {
        ...process.env,
        MOZ_HEADLESS: "1",
        MOZ_REMOTE_ALLOW_SYSTEM_ACCESS: "1",
      },
    },
  );
  child.once("error", (error) => {
    spawnError = error;
  });
  child.stderr.on("data", (chunk) => {
    const lines = chunk.toString().split(/\r?\n/);
    for (const line of lines) {
      if (!line) continue;
      stderrLines.push(line);
    }
    if (stderrLines.length > 200) stderrLines.splice(0, stderrLines.length - 200);
  });
  const checkEarly = () => {
    if (spawnError) {
      return `Could not start Firefox (${firefoxBinary}): ${spawnError.message}. Install Firefox or set FIREFOX.`;
    }
    if (child.exitCode !== null || child.signalCode !== null) {
      return `Firefox exited before Marionette connected (status ${child.exitCode ?? child.signalCode}): ${stderrLines
        .slice(-10)
        .join(" | ")}`;
    }
    return null;
  };
  return { child, stderrLines, checkEarly };
}

export async function closeFirefox(child, client) {
  if (client) {
    try {
      await client.request("Marionette:Quit", {});
    } catch {}
    client.close();
  }
  if (!child || child.pid === undefined) return;
  if (await waitForExit(child, 5000)) return;
  child.kill("SIGTERM");
  if (await waitForExit(child, 3000)) return;
  child.kill("SIGKILL");
  await waitForExit(child, 2000);
}

export async function closeServer(server) {
  if (!server) return;
  await new Promise((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections?.();
  });
}

export async function collectConsoleErrors(client, fixtureOrigin, uuid) {
  await client.setContext("chrome");
  let messages = [];
  try {
    messages = await client.execute(`
      return Services.console.getMessageArray().map((message) => String(message.message ?? ""));
    `);
  } finally {
    await client.setContext("content");
  }
  const extensionOrigin = `moz-extension://${uuid}/`;
  const errors = [];
  for (const message of messages ?? []) {
    const match =
      /\[JavaScript Error:\s*"([\s\S]*?)"\s*\{file: "([^"]+)"\s*,?\s*line:?\s*(\d+)\}/.exec(
        message,
      );
    if (!match) continue;
    const [, errorText, file, line] = match;
    if (!file.startsWith(fixtureOrigin) && !file.startsWith(extensionOrigin)) continue;
    errors.push(`JavaScript error: ${file}, line ${line}: ${errorText}`);
  }
  return errors;
}

export function collectStderrErrors(stderr, fixtureOrigin, uuid) {
  const extensionOrigin = `moz-extension://${uuid}/`;
  const errors = [];
  for (const line of stderr.split(/\r?\n/)) {
    const match = /^JavaScript error: (.*), line (\d+): (.*)$/.exec(line.trim());
    if (!match) continue;
    if (match[1].startsWith(fixtureOrigin) || match[1].startsWith(extensionOrigin)) {
      errors.push(line.trim());
    }
  }
  return errors;
}
