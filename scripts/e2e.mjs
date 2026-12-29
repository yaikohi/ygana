import assert from "node:assert/strict";
import { spawn, spawnSync } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { isDeepStrictEqual } from "node:util";
import { startTestServer } from "./serve.mjs";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const extensionDir = path.join(repoRoot, ".output", "firefox-mv3");
const extensionId = "ygana@ygana.local";
const firefoxBinary = process.env.FIREFOX || "firefox";
const npmBinary = process.platform === "win32" ? "npm.cmd" : "npm";

const staticText = "今日はいい天気ですね。私は日本語を勉強しています。";
const staticExpected = [
  ["今日", "きょう"],
  ["天気", "てんき"],
  ["私", "わたし"],
  ["日本語", "にほんご"],
  ["勉強", "べんきょう"],
];
const staticKatakanaExpected = [
  ["今日", "キョウ"],
  ["天気", "テンキ"],
  ["私", "ワタシ"],
  ["日本語", "ニホンゴ"],
  ["勉強", "ベンキョウ"],
];
const dynamicText = "動的に追加された文章でも振り仮名が付きます。";
const dynamicExpected = [
  ["動的", "どうてき"],
  ["追加", "ついか"],
  ["文章", "ぶんしょう"],
  ["振り", "ふり"],
  ["仮名", "かめい"],
  ["付き", "つき"],
];
const updatedTitle = "日本語の動的タイトル";
const spacedText = "新しいページの漢字も振り仮名が付きます。";
const spaExpected = [
  ["新しい", "あたらしい"],
  ["漢字", "かんじ"],
  ["振り", "ふり"],
  ["仮名", "かめい"],
  ["付き", "つき"],
];
const spaKatakanaExpected = [
  ["新しい", "アタラシイ"],
  ["漢字", "カンジ"],
  ["振り", "フリ"],
  ["仮名", "カメイ"],
  ["付き", "ツキ"],
];
const spaCodeText = "SPAの漢字はそのまま";
const spaTranslateText = "翻訳しないSPAの漢字";

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

class MarionetteClient {
  constructor(socket) {
    this.socket = socket;
    this.buffer = Buffer.alloc(0);
    this.nextId = 1;
    this.pending = new Map();
    this.greeted = false;
    this.closed = false;
    this.ready = new Promise((resolve, reject) => {
      this.resolveReady = resolve;
      this.rejectReady = reject;
    });
    this.ready.catch(() => {});
    socket.on("data", (chunk) => this.onData(chunk));
    socket.on("error", (error) => this.handleClosed(error));
    socket.on("close", () => this.handleClosed(new Error("Marionette connection closed")));
  }

  static async connect(port, { timeout = 30000, checkEarly = () => null } = {}) {
    const deadline = Date.now() + timeout;
    let lastError;
    while (Date.now() < deadline) {
      const early = checkEarly();
      if (early) throw new Error(early);
      try {
        return await new Promise((resolve, reject) => {
          const socket = net.connect(port, "127.0.0.1");
          const onError = (error) => {
            socket.destroy();
            reject(error);
          };
          socket.once("error", onError);
          socket.once("connect", () => {
            socket.off("error", onError);
            const client = new MarionetteClient(socket);
            client.ready.then(
              () => resolve(client),
              (error) => {
                client.close();
                reject(error);
              },
            );
          });
        });
      } catch (error) {
        lastError = error;
        await delay(100);
      }
    }
    const early = checkEarly();
    throw new Error(
      early ??
        `Timed out connecting to Firefox Marionette on port ${port}${
          lastError ? `: ${lastError.message}` : ""
        }`,
    );
  }

  onData(chunk) {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (true) {
      const colon = this.buffer.indexOf(0x3a);
      if (colon === -1) return;
      const length = Number(this.buffer.subarray(0, colon).toString());
      if (!Number.isFinite(length)) {
        this.handleClosed(new Error("Invalid Marionette packet header"));
        return;
      }
      if (this.buffer.length < colon + 1 + length) return;
      const raw = this.buffer.subarray(colon + 1, colon + 1 + length).toString();
      this.buffer = this.buffer.subarray(colon + 1 + length);
      let message;
      try {
        message = JSON.parse(raw);
      } catch (error) {
        this.handleClosed(error);
        return;
      }
      if (!Array.isArray(message)) {
        if (!this.greeted) {
          this.greeted = true;
          this.resolveReady();
        }
        continue;
      }
      if (message[0] !== 1) continue;
      const pending = this.pending.get(message[1]);
      if (!pending) continue;
      this.pending.delete(message[1]);
      pending.resolve({ error: message[2], value: message[3] });
    }
  }

  handleClosed(error) {
    if (this.closed) return;
    this.closed = true;
    if (!this.greeted) this.rejectReady(error);
    for (const pending of this.pending.values()) {
      pending.reject(error);
    }
    this.pending.clear();
  }

  async request(name, params = {}) {
    await this.ready;
    if (this.closed) throw new Error("Marionette connection is closed");
    const id = this.nextId++;
    const json = JSON.stringify([0, id, name, params]);
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error(`Marionette command timed out: ${name}`));
      }, 30000);
      this.pending.set(id, {
        resolve: (response) => {
          clearTimeout(timer);
          if (response.error) {
            const error = new Error(
              `${name}: ${response.error.error}: ${response.error.message}`,
            );
            if (response.error.stacktrace) error.stack = response.error.stacktrace;
            reject(error);
            return;
          }
          resolve(response.value);
        },
        reject: (error) => {
          clearTimeout(timer);
          reject(error);
        },
      });
      this.socket.write(`${Buffer.byteLength(json)}:${json}`);
    });
  }

  async execute(script, args = []) {
    const result = await this.request("WebDriver:ExecuteScript", { script, args });
    return result?.value;
  }

  async navigate(url) {
    await this.request("WebDriver:Navigate", { url });
  }

  async setContext(value) {
    await this.request("Marionette:SetContext", { value });
  }

  close() {
    this.closed = true;
    this.socket.destroy();
  }
}

async function getFreePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.once("error", reject);
    server.listen(0, "127.0.0.1", () => {
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Could not allocate a Marionette port"));
        return;
      }
      const port = address.port;
      server.close(() => resolve(port));
    });
  });
}

function runCommand(binary, args) {
  const result = spawnSync(binary, args, { cwd: repoRoot, stdio: "inherit" });
  if (result.error) throw new Error(`Failed to run ${binary}: ${result.error.message}`);
  if (result.status !== 0) {
    throw new Error(`${binary} ${args.join(" ")} exited with status ${result.status}`);
  }
}

function pageStateScript(selector) {
  return `
    const root = document.querySelector(${JSON.stringify(selector)});
    if (!root) return null;
    const pairs = [...root.querySelectorAll("ruby.ygana-ruby")].map((ruby) => [
      [...ruby.childNodes]
        .filter((node) => node.nodeName !== "RT")
        .map((node) => node.textContent)
        .join(""),
      ruby.querySelector("rt")?.textContent ?? "",
    ]);
    const clone = root.cloneNode(true);
    clone.querySelectorAll("rt").forEach((rt) => rt.remove());
    return {
      pairs,
      baseText: clone.textContent,
      textContent: root.textContent,
      rubyCount: root.querySelectorAll("ruby.ygana-ruby").length,
      nestedRubyCount: root.querySelectorAll("ruby ruby").length,
      html: root.innerHTML,
    };
  `;
}

function definePageHelpers(client) {
  return {
    async waitFor(label, script, predicate, timeout = 15000) {
      const deadline = Date.now() + timeout;
      let last;
      let lastError;
      while (Date.now() < deadline) {
        try {
          last = await client.execute(script);
          if (predicate(last)) return last;
        } catch (error) {
          lastError = error;
        }
        await delay(100);
      }
      const detail = lastError ? lastError.message : JSON.stringify(last ?? null);
      throw new Error(`Timed out waiting for ${label}. Last value: ${detail}`);
    },
    waitForState(label, selector, expectedPairs, timeout = 15000) {
      return this.waitFor(
        label,
        pageStateScript(selector),
        (state) => state !== null && isDeepStrictEqual(state.pairs, expectedPairs),
        timeout,
      );
    },
  };
}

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

async function collectConsoleErrors(client, fixtureOrigin, uuid) {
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
    const match = /\[JavaScript Error:\s*"([\s\S]*?)"\s*\{file: "([^"]+)"\s*,?\s*line:?\s*(\d+)\}/.exec(
      message,
    );
    if (!match) continue;
    const [, errorText, file, line] = match;
    if (!file.startsWith(fixtureOrigin) && !file.startsWith(extensionOrigin)) continue;
    errors.push(`JavaScript error: ${file}, line ${line}: ${errorText}`);
  }
  return errors;
}

function collectStderrErrors(stderr, fixtureOrigin, uuid) {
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

async function launchFirefox(profileDir, port) {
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

async function closeFirefox(child, client) {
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

async function closeServer(server) {
  if (!server) return;
  await new Promise((resolve) => {
    server.close(() => resolve());
    server.closeAllConnections?.();
  });
}

async function runSmokeTest() {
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
    const page = definePageHelpers(client);

    try {
      await client.navigate(fixtureUrl);
      const staticState = await page.waitForState("static annotations", "#static", staticExpected);
      assert.deepEqual(staticState.pairs, staticExpected, "static paragraph readings");
      assert.equal(staticState.baseText, staticText, "static paragraph base text");
      assert.equal(staticState.rubyCount, staticExpected.length, "static paragraph ruby count");
      assert.equal(staticState.nestedRubyCount, 0, "static paragraph nested ruby");

      const excluded = await client.execute(`
        const siteRuby = document.querySelector("ruby:not(.ygana-ruby)");
        const title = document.querySelector("title");
        const input = document.querySelector("input");
        const textarea = document.getElementById("textarea-sample");
        const code = document.getElementById("code-sample");
        const editable = document.getElementById("editable-sample");
        const translate = document.getElementById("translate-sample");
        return {
          title: document.title,
          titleText: title?.textContent ?? null,
          titleChildren: title?.childElementCount ?? null,
          titleRubyCount: document.querySelectorAll("title ruby").length,
          siteRubyHtml: siteRuby?.outerHTML ?? null,
          siteRubyCount: document.querySelectorAll("ruby:not(.ygana-ruby)").length,
          inputValue: input?.value ?? null,
          inputAttribute: input?.getAttribute("value") ?? null,
          codeText: code?.textContent ?? null,
          codeRubyCount: code?.querySelectorAll("ruby").length ?? null,
          textareaValue: textarea?.value ?? null,
          textareaText: textarea?.textContent ?? null,
          textareaRubyCount: textarea?.querySelectorAll("ruby").length ?? null,
          editableText: editable?.textContent ?? null,
          editableRubyCount: editable?.querySelectorAll("ruby").length ?? null,
          translateText: translate?.textContent ?? null,
          translateRubyCount: translate?.querySelectorAll("ruby").length ?? null,
        };
      `);
      assert.equal(excluded.title, "Ygana test page", "page title");
      assert.equal(excluded.titleText, "Ygana test page", "title text");
      assert.equal(excluded.titleChildren, 0, "title child elements");
      assert.equal(excluded.titleRubyCount, 0, "title ruby");
      assert.equal(excluded.siteRubyCount, 1, "existing site ruby count");
      assert.equal(
        excluded.siteRubyHtml,
        "<ruby>漢字<rt>かんじ</rt></ruby>",
        "existing site ruby markup",
      );
      assert.equal(excluded.inputValue, "漢字の入力欄は触らない", "input value");
      assert.equal(excluded.inputAttribute, "漢字の入力欄は触らない", "input value attribute");
      assert.equal(excluded.codeText, 'const 漢字 = "not touched";', "code text");
      assert.equal(excluded.codeRubyCount, 0, "code ruby");
      assert.equal(excluded.textareaValue, "漢字のテキストエリアは触らない", "textarea value");
      assert.equal(excluded.textareaText, "漢字のテキストエリアは触らない", "textarea text");
      assert.equal(excluded.textareaRubyCount, 0, "textarea ruby");
      assert.equal(excluded.editableText, "コンテンツエディタブルの中身は触らない", "editable text");
      assert.equal(excluded.editableRubyCount, 0, "editable ruby");
      assert.equal(excluded.translateText, "翻訳しない領域の漢字は触らない", "translate text");
      assert.equal(excluded.translateRubyCount, 0, "translate ruby");

      const hoverStarted = await client.execute(`
        const ruby = document.querySelector("#static ruby.ygana-ruby");
        if (!ruby) return false;
        ruby.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
        return true;
      `);
      assert.equal(hoverStarted, true, "hovered ruby exists");
      const tooltip = await page.waitFor(
        "hover dictionary tooltip",
        `
          const tooltip = document.querySelector(".ygana-dictionary-tooltip");
          if (!tooltip || tooltip.hidden) return null;
          const entries = [...tooltip.querySelectorAll(".ygana-dictionary-entry")].map((entry) => ({
            kanji: entry.getAttribute("data-kanji"),
            text: entry.textContent ?? "",
          }));
          const style = getComputedStyle(tooltip);
          const rect = tooltip.getBoundingClientRect();
          return {
            entries,
            text: tooltip.textContent ?? "",
            position: style.position,
            pointerEvents: style.pointerEvents,
            left: parseFloat(style.left),
            top: parseFloat(style.top),
            rect: { left: rect.left, top: rect.top, right: rect.right, bottom: rect.bottom },
            viewport: { width: innerWidth, height: innerHeight },
          };
        `,
        (value) => value !== null,
      );
      assert.deepEqual(
        tooltip.entries.map((entry) => entry.kanji),
        ["今", "日"],
        "tooltip entries in base-text order",
      );
      for (const expected of ["今", "日", "こん", "いま", "にち", "ひ", "now", "day"]) {
        assert.ok(tooltip.text.includes(expected), `tooltip includes ${expected}`);
      }
      assert.equal(tooltip.position, "fixed", "tooltip position");
      assert.equal(tooltip.pointerEvents, "none", "tooltip pointer events");
      assert.ok(Number.isFinite(tooltip.left) && Number.isFinite(tooltip.top), "tooltip position values");
      assert.ok(tooltip.left >= 0 && tooltip.left <= tooltip.viewport.width, "tooltip left in viewport");
      assert.ok(tooltip.top >= 0 && tooltip.top <= tooltip.viewport.height, "tooltip top in viewport");
      assert.ok(tooltip.rect.left >= -1, "tooltip rect left in viewport");
      assert.ok(tooltip.rect.top >= -1, "tooltip rect top in viewport");
      assert.ok(tooltip.rect.right <= tooltip.viewport.width + 1, "tooltip rect right in viewport");
      assert.ok(tooltip.rect.bottom <= tooltip.viewport.height + 1, "tooltip rect bottom in viewport");

      await delay(400);
      const tooltipAfterObserver = await client.execute(`
        const tooltip = document.querySelector(".ygana-dictionary-tooltip");
        return tooltip
          ? {
              rubyCount: tooltip.querySelectorAll("ruby").length,
              entryCount: tooltip.querySelectorAll(".ygana-dictionary-entry").length,
              entries: [...tooltip.querySelectorAll(".ygana-dictionary-entry")].map((entry) => entry.getAttribute("data-kanji")),
              staticRubyCount: document.querySelectorAll("#static ruby.ygana-ruby").length,
            }
          : null;
      `);
      assert.deepEqual(
        tooltipAfterObserver,
        { rubyCount: 0, entryCount: 2, entries: ["今", "日"], staticRubyCount: staticExpected.length },
        "tooltip excluded from annotation processing",
      );

      await client.execute(`
        const ruby = document.querySelector("#static ruby.ygana-ruby");
        ruby?.dispatchEvent(new PointerEvent("pointerout", { bubbles: true }));
        return true;
      `);
      await page.waitFor(
        "tooltip hidden after pointerout",
        `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? tooltip.hidden : null;`,
        (value) => value === true,
      );

      const focusedRuby = await client.execute(`
        const ruby = document.querySelector("#static ruby.ygana-ruby");
        if (!ruby) return false;
        ruby.focus();
        return document.activeElement === ruby;
      `);
      assert.equal(focusedRuby, true, "ruby receives keyboard focus");
      await page.waitFor(
        "focus dictionary tooltip",
        `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? !tooltip.hidden : false;`,
        (value) => value === true,
      );
      await client.execute(`
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        return true;
      `);
      await page.waitFor(
        "tooltip hidden after Escape",
        `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? tooltip.hidden : null;`,
        (value) => value === true,
      );
      await client.execute(`document.querySelector("#static ruby.ygana-ruby")?.blur(); return true;`);

      await client.execute(`
        const siteRuby = document.querySelector("ruby:not(.ygana-ruby)");
        siteRuby?.dispatchEvent(new PointerEvent("pointerover", { bubbles: true }));
        return true;
      `);
      await delay(300);
      const siteRubyAfterHover = await client.execute(`
        const tooltip = document.querySelector(".ygana-dictionary-tooltip");
        const siteRuby = document.querySelector("ruby:not(.ygana-ruby)");
        return {
          tooltipHidden: tooltip ? tooltip.hidden : null,
          siteRubyHtml: siteRuby?.outerHTML ?? null,
        };
      `);
      assert.equal(siteRubyAfterHover.tooltipHidden, true, "site ruby does not show tooltip");
      assert.equal(
        siteRubyAfterHover.siteRubyHtml,
        "<ruby>漢字<rt>かんじ</rt></ruby>",
        "site ruby untouched by tooltip hover",
      );

      await client.execute(`document.getElementById("add").click(); return true;`);
      const dynamicState = await page.waitForState(
        "dynamic annotations",
        "#dynamic p",
        dynamicExpected,
      );
      assert.deepEqual(dynamicState.pairs, dynamicExpected, "dynamic paragraph readings");
      assert.equal(dynamicState.baseText, dynamicText, "dynamic paragraph base text");
      assert.equal(dynamicState.nestedRubyCount, 0, "dynamic paragraph nested ruby");
      const staticAfterDynamic = await client.execute(pageStateScript("#static"));
      assert.equal(staticAfterDynamic.html, staticState.html, "static markup after dynamic insert");

      await client.execute(
        `document.getElementById("update-excluded").click(); return true;`,
      );
      await page.waitFor(
        "updated page title",
        `return document.title === ${JSON.stringify(updatedTitle)} && document.getElementById("title-status")?.textContent === "Updated (see tab title)";`,
        (value) => value === true,
      );
      await delay(1000);
      const excludedAfterUpdate = await client.execute(`
        const title = document.querySelector("title");
        const code = document.getElementById("dynamic-code");
        const editable = document.getElementById("dynamic-editable");
        const translate = document.getElementById("dynamic-translate");
        return {
          title: document.title,
          titleText: title?.textContent ?? null,
          titleChildren: title?.childElementCount ?? null,
          titleRubyCount: document.querySelectorAll("title ruby").length,
          codeText: code?.textContent ?? null,
          codeRubyCount: code?.querySelectorAll("ruby").length ?? null,
          editableText: editable?.textContent ?? null,
          editableRubyCount: editable?.querySelectorAll("ruby").length ?? null,
          translateText: translate?.textContent ?? null,
          translateRubyCount: translate?.querySelectorAll("ruby").length ?? null,
        };
      `);
      assert.equal(excludedAfterUpdate.title, updatedTitle, "updated title");
      assert.equal(excludedAfterUpdate.titleText, updatedTitle, "updated title text");
      assert.equal(excludedAfterUpdate.titleChildren, 0, "updated title child elements");
      assert.equal(excludedAfterUpdate.titleRubyCount, 0, "updated title ruby");
      assert.equal(excludedAfterUpdate.codeText, 'const 動的 = "plain"; 更新', "dynamic code text");
      assert.equal(excludedAfterUpdate.codeRubyCount, 0, "dynamic code ruby");
      assert.equal(
        excludedAfterUpdate.editableText,
        "編集された漢字の文章",
        "dynamic editable text",
      );
      assert.equal(excludedAfterUpdate.editableRubyCount, 0, "dynamic editable ruby");
      assert.equal(
        excludedAfterUpdate.translateText,
        "更新された翻訳しない漢字",
        "dynamic translate text",
      );
      assert.equal(excludedAfterUpdate.translateRubyCount, 0, "dynamic translate ruby");

      const spaResult = await client.execute(`
        const view = document.createElement("main");
        view.id = "spa-view";
        const text = document.createElement("p");
        text.id = "spa-text";
        text.textContent = ${JSON.stringify(spacedText)};
        const code = document.createElement("pre");
        const codeEl = document.createElement("code");
        codeEl.id = "spa-code";
        codeEl.textContent = ${JSON.stringify(spaCodeText)};
        code.append(codeEl);
        const translate = document.createElement("p");
        translate.id = "spa-translate";
        translate.setAttribute("translate", "no");
        translate.textContent = ${JSON.stringify(spaTranslateText)};
        view.append(text, code, translate);
        document.body.replaceChildren(view);
        history.pushState({}, "", "/test.html?view=spa");
        return { url: location.href };
      `);
      assert.equal(spaResult.url, spaUrl, "SPA route URL");

      const spaState = await page.waitForState("SPA annotations", "#spa-text", spaExpected);
      assert.deepEqual(spaState.pairs, spaExpected, "SPA paragraph readings");
      assert.equal(spaState.baseText, spacedText, "SPA paragraph base text");
      assert.equal(spaState.rubyCount, spaExpected.length, "SPA paragraph ruby count");
      assert.equal(spaState.nestedRubyCount, 0, "SPA paragraph nested ruby");

      const spaExcluded = await client.execute(`
        const code = document.getElementById("spa-code");
        const translate = document.getElementById("spa-translate");
        return {
          codeText: code?.textContent ?? null,
          codeRubyCount: code?.querySelectorAll("ruby").length ?? null,
          translateText: translate?.textContent ?? null,
          translateRubyCount: translate?.querySelectorAll("ruby").length ?? null,
          translateAttribute: translate?.getAttribute("translate") ?? null,
        };
      `);
      assert.equal(spaExcluded.codeText, spaCodeText, "SPA code text");
      assert.equal(spaExcluded.codeRubyCount, 0, "SPA code ruby");
      assert.equal(spaExcluded.translateText, spaTranslateText, "SPA translate text");
      assert.equal(spaExcluded.translateRubyCount, 0, "SPA translate ruby");
      assert.equal(spaExcluded.translateAttribute, "no", "SPA translate attribute");

      const spaBeforeReprocess = spaState.html;
      await client.execute(`
        const wrapper = document.createElement("section");
        wrapper.id = "spa-reprocessed";
        const existing = document.getElementById("spa-text");
        wrapper.append(existing);
        document.getElementById("spa-view").append(wrapper);
        return true;
      `);
      await delay(1000);
      const spaAfterReprocess = await client.execute(pageStateScript("#spa-text"));
      assert.equal(
        spaAfterReprocess.html,
        spaBeforeReprocess,
        "repeated processing changed rendered markup",
      );
      assert.deepEqual(spaAfterReprocess.pairs, spaExpected, "repeated processing readings");
      assert.equal(spaAfterReprocess.baseText, spacedText, "repeated processing base text");
      assert.equal(spaAfterReprocess.nestedRubyCount, 0, "repeated processing nested ruby");

      await client.execute(`window.__yganaE2eMarker = "alive"; return true;`);

      const optionsWindow = await client.request("WebDriver:NewWindow", {
        type: "tab",
        focus: true,
      });
      const optionsHandle = optionsWindow.handle ?? optionsWindow.value?.handle;
      if (!optionsHandle) throw new Error("Could not create the options tab");
      await client.request("WebDriver:SwitchToWindow", { handle: optionsHandle });
      await client.navigate(optionsUrl);
      await page.waitFor(
        "initial options state",
        `
          const hiragana = document.querySelector('input[name="readingScript"][value="hiragana"]');
          const katakana = document.querySelector('input[name="readingScript"][value="katakana"]');
          if (!hiragana || !katakana) return null;
          return {
            form: Boolean(document.getElementById("appearance-form")),
            hiragana: hiragana.checked,
            katakana: katakana.checked,
            hoverOnly: document.getElementById("hover-only")?.checked ?? null,
          };
        `,
        (state) =>
          state !== null &&
          state.form &&
          state.hiragana &&
          !state.katakana &&
          state.hoverOnly === false,
      );

      await client.execute(`
        const input = document.querySelector('input[name="readingScript"][value="katakana"]');
        input.checked = true;
        input.dispatchEvent(new Event("change", { bubbles: true }));
        const hoverOnly = document.getElementById("hover-only");
        hoverOnly.checked = true;
        hoverOnly.dispatchEvent(new Event("change", { bubbles: true }));
        return true;
      `);
      await page.waitFor(
        "options save",
        `
          const status = document.getElementById("status")?.textContent ?? "";
          const hiragana = document.querySelector('input[name="readingScript"][value="hiragana"]');
          const katakana = document.querySelector('input[name="readingScript"][value="katakana"]');
          return {
            status,
            hiragana: hiragana?.checked ?? null,
            katakana: katakana?.checked ?? null,
            hoverOnly: document.getElementById("hover-only")?.checked ?? null,
          };
        `,
        (state) =>
          state !== null &&
          state.status === "Saved." &&
          state.katakana &&
          !state.hiragana &&
          state.hoverOnly === true,
      );
      const storedAppearance = await client.execute(`
        return browser.storage.local.get("appearance").then((stored) => stored.appearance ?? null);
      `);
      assert.equal(storedAppearance?.readingScript, "katakana", "stored reading script");
      assert.equal(storedAppearance?.hoverOnly, true, "stored hover-only mode");

      await client.request("WebDriver:SwitchToWindow", { handle: fixtureHandle });
      const liveState = await page.waitForState(
        "live reading-script update",
        "#spa-text",
        spaKatakanaExpected,
      );
      assert.deepEqual(liveState.pairs, spaKatakanaExpected, "live katakana readings");
      assert.equal(liveState.baseText, spacedText, "live update base text");
      assert.equal(liveState.nestedRubyCount, 0, "live update nested ruby");
      await page.waitFor(
        "hover-only class after options change",
        `return document.documentElement.classList.contains("ygana-hover-only");`,
        (value) => value === true,
      );
      const hoverOnlyState = await client.execute(`
        const ruby = document.querySelector("#spa-text ruby.ygana-ruby");
        const rt = ruby?.querySelector("rt");
        return ruby && rt
          ? {
              visibility: getComputedStyle(rt).visibility,
              tabindex: ruby.getAttribute("tabindex"),
            }
          : null;
      `);
      assert.deepEqual(
        hoverOnlyState,
        { visibility: "hidden", tabindex: "0" },
        "hover-only hides readings and keeps Ygana rubies focusable",
      );
      const hoverOnlyFocused = await client.execute(`
        const ruby = document.querySelector("#spa-text ruby.ygana-ruby");
        if (!ruby) return false;
        ruby.focus();
        return document.activeElement === ruby;
      `);
      assert.equal(hoverOnlyFocused, true, "hover-only ruby receives focus");
      const hoverOnlyTooltip = await page.waitFor(
        "hover-only focus tooltip",
        `
          const ruby = document.querySelector("#spa-text ruby.ygana-ruby");
          const rt = ruby?.querySelector("rt");
          const tooltip = document.querySelector(".ygana-dictionary-tooltip");
          if (!ruby || !rt || !tooltip || tooltip.hidden) return null;
          return {
            visibility: getComputedStyle(rt).visibility,
            entries: [...tooltip.querySelectorAll(".ygana-dictionary-entry")].map((entry) => entry.getAttribute("data-kanji")),
            text: tooltip.textContent ?? "",
          };
        `,
        (value) => value !== null,
      );
      assert.equal(hoverOnlyTooltip.visibility, "visible", "focused hover-only reading visible");
      assert.deepEqual(hoverOnlyTooltip.entries, ["新"], "focused tooltip entry");
      assert.ok(hoverOnlyTooltip.text.includes("シン"), "tooltip uses katakana readings");
      assert.ok(hoverOnlyTooltip.text.includes("アタラ.シイ"), "tooltip includes katakana kun reading");
      await client.execute(`
        document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }));
        return true;
      `);
      await page.waitFor(
        "tooltip hidden after Escape in hover-only",
        `const tooltip = document.querySelector(".ygana-dictionary-tooltip"); return tooltip ? tooltip.hidden : null;`,
        (value) => value === true,
      );
      const focusAfterEscape = await client.execute(`
        const ruby = document.querySelector("#spa-text ruby.ygana-ruby");
        const rt = ruby?.querySelector("rt");
        return ruby && rt
          ? {
              active: document.activeElement === ruby,
              visibility: getComputedStyle(rt).visibility,
            }
          : null;
      `);
      assert.deepEqual(
        focusAfterEscape,
        { active: true, visibility: "visible" },
        "Escape hides tooltip without clearing focused reading",
      );
      await client.execute(`document.querySelector("#spa-text ruby.ygana-ruby")?.blur(); return true;`);
      await page.waitFor(
        "reading hidden after blur in hover-only",
        `
          const rt = document.querySelector("#spa-text ruby.ygana-ruby rt");
          return rt ? getComputedStyle(rt).visibility : null;
        `,
        (value) => value === "hidden",
      );
      const liveMarker = await client.execute(`
        return {
          marker: window.__yganaE2eMarker ?? null,
          href: location.href,
        };
      `);
      assert.equal(liveMarker.marker, "alive", "fixture page reloaded during live update");
      assert.equal(liveMarker.href, spaUrl, "fixture page URL during live update");

      await client.navigate(spaUrl);
      const reloadedState = await page.waitForState(
        "persisted katakana after reload",
        "#static",
        staticKatakanaExpected,
      );
      assert.equal(reloadedState.baseText, staticText, "reloaded base text");
      assert.equal(reloadedState.nestedRubyCount, 0, "reloaded nested ruby");
      await page.waitFor(
        "persisted hover-only class after reload",
        `return document.documentElement.classList.contains("ygana-hover-only");`,
        (value) => value === true,
      );
      const reloadedHoverOnly = await client.execute(`
        const ruby = document.querySelector("#static ruby.ygana-ruby");
        const rt = ruby?.querySelector("rt");
        return ruby && rt
          ? {
              visibility: getComputedStyle(rt).visibility,
              tabindex: ruby.getAttribute("tabindex"),
            }
          : null;
      `);
      assert.deepEqual(
        reloadedHoverOnly,
        { visibility: "hidden", tabindex: "0" },
        "hover-only persisted after reload",
      );

      await client.request("WebDriver:SwitchToWindow", { handle: optionsHandle });
      await client.navigate(optionsUrl);
      await page.waitFor(
        "options reflects stored value",
        `
          const hiragana = document.querySelector('input[name="readingScript"][value="hiragana"]');
          const katakana = document.querySelector('input[name="readingScript"][value="katakana"]');
          if (!hiragana || !katakana) return null;
          return {
            hiragana: hiragana.checked,
            katakana: katakana.checked,
            hoverOnly: document.getElementById("hover-only")?.checked ?? null,
          };
        `,
        (state) =>
          state !== null &&
          state.katakana &&
          !state.hiragana &&
          state.hoverOnly === true,
      );
      const reloadedStoredAppearance = await client.execute(`
        return browser.storage.local.get("appearance").then((stored) => stored.appearance ?? null);
      `);
      assert.equal(
        reloadedStoredAppearance?.readingScript,
        "katakana",
        "stored reading script after reload",
      );
      assert.equal(
        reloadedStoredAppearance?.hoverOnly,
        true,
        "stored hover-only mode after reload",
      );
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
          failure = failure
            ? new Error(`${failure.message}\n${error.message}`)
            : error;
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

runSmokeTest().then(
  () => {
    console.log("Firefox e2e smoke test passed");
  },
  (error) => {
    console.error(`Firefox e2e smoke test failed: ${error.message}`);
    if (error.stack) console.error(error.stack);
    process.exitCode = 1;
  },
);
