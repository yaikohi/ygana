import net from "node:net";

export const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

export async function getFreePort() {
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

export class MarionetteClient {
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
