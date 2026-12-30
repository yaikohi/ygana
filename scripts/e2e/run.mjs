import { spawnSync } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { MarionetteClient, getFreePort } from "../marionette.mjs";
import { startTestServer } from "../serve.mjs";
import {
  closeFirefox,
  closeServer,
  collectConsoleErrors,
  collectStderrErrors,
  launchFirefox,
} from "./browser.mjs";
import { definePageHelpers } from "./page.mjs";
import { runScenarios } from "./scenarios.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const extensionDir = path.join(repoRoot, ".output", "firefox-mv3");
const extensionId = "ygana@ygana.local";
const npmBinary = process.platform === "win32" ? "npm.cmd" : "npm";

function runCommand(binary, args) {
  const result = spawnSync(binary, args, { cwd: repoRoot, stdio: "inherit" });
  if (result.error) throw new Error(`Failed to run ${binary}: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`${binary} ${args.join(" ")} exited with status ${result.status}`);
  }
}

export async function runSmokeTest() {
  runCommand(npmBinary, ["run", "build"]);

  const profileDir = await mkdtemp(path.join(os.tmpdir(), "ygana-e2e-"));
  let server;
  let firefox;
  let client;
  let failure = null;
  let fixtureOrigin = "";
  let uuid = "";

  try {
    const started = await startTestServer(0);
    server = started.server;
    const baseUrl = `http://127.0.0.1:${started.port}`;
    fixtureOrigin = baseUrl;
    const fixtureUrl = `${baseUrl}/test.html`;
    const spaUrl = `${baseUrl}/test.html?view=spa`;

    const marionettePort = await getFreePort();
    firefox = await launchFirefox(profileDir, marionettePort);
    client = await MarionetteClient.connect(marionettePort, {
      checkEarly: firefox.checkEarly,
    });

    await client.request("WebDriver:NewSession", { capabilities: {} });
    const newWindow = await client.request("WebDriver:NewWindow", {
      type: "tab",
      focus: true,
    });
    const fixtureHandle = newWindow.handle ?? newWindow.value?.handle;
    if (!fixtureHandle) throw new Error("Could not create the fixture tab");
    await client.request("WebDriver:SwitchToWindow", { handle: fixtureHandle });

    const installed = await client.request("Addon:Install", {
      path: extensionDir,
      temporary: true,
    });
    const installedId = typeof installed === "string" ? installed : installed?.value;
    if (installedId !== extensionId) {
      throw new Error(`Unexpected installed add-on id: ${String(installedId)}`);
    }

    await client.setContext("chrome");
    const extensionHostname = await client.execute(`
      const policy = WebExtensionPolicy.getByID(${JSON.stringify(extensionId)});
      return policy ? policy.mozExtensionHostname : null;
    `);
    await client.setContext("content");
    if (typeof extensionHostname !== "string" || extensionHostname.length === 0) {
      throw new Error("Could not determine the temporary extension hostname");
    }
    uuid = extensionHostname;
    const optionsUrl = `moz-extension://${uuid}/options.html`;
    const popupUrl = `moz-extension://${uuid}/popup.html`;
    const page = definePageHelpers(client);

    try {
      await runScenarios({
        client,
        page,
        urls: { fixtureUrl, spaUrl, optionsUrl, popupUrl },
        fixtureHandle,
      });
    } catch (error) {
      failure = error;
    }

    if (client && uuid) {
      try {
        const consoleErrors = await collectConsoleErrors(client, fixtureOrigin, uuid);
        const stderrErrors = collectStderrErrors(
          firefox.stderrLines.join("\n"),
          fixtureOrigin,
          uuid,
        );
        const browserErrors = [...new Set([...consoleErrors, ...stderrErrors])];
        if (browserErrors.length > 0) {
          const error = new Error(
            `Uncaught browser errors:\n${browserErrors.map((line) => `- ${line}`).join("\n")}`,
          );
          failure = failure ? new Error(`${failure.message}\n${error.message}`) : error;
        }
      } catch (error) {
        failure = failure
          ? new Error(`${failure.message}\nCould not collect browser errors: ${error.message}`)
          : error;
      }
    }
  } catch (error) {
    failure = failure ?? error;
  } finally {
    try {
      await closeFirefox(firefox?.child, client);
    } finally {
      try {
        await closeServer(server);
      } finally {
        await rm(profileDir, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
      }
    }
  }

  if (failure) throw failure;
}
