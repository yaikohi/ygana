import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";

const defaultRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "fixtures");

const types = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};

export function createTestServer(rootDir = defaultRoot) {
  return createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://localhost");
    const rel = url.pathname === "/" ? "/test.html" : url.pathname;
    const file = path.join(rootDir, path.normalize(rel));
    if (!file.startsWith(rootDir)) {
      res.writeHead(403).end();
      return;
    }
    try {
      const body = await readFile(file);
      res.writeHead(200, {
        "content-type": types[path.extname(file)] ?? "application/octet-stream",
      });
      res.end(body);
    } catch {
      res.writeHead(404).end("not found");
    }
  });
}

export function startTestServer(port = 0) {
  const server = createTestServer();
  return new Promise((resolve, reject) => {
    const onError = (error) => reject(error);
    server.once("error", onError);
    server.listen(port, "127.0.0.1", () => {
      server.off("error", onError);
      const address = server.address();
      if (!address || typeof address === "string") {
        server.close();
        reject(new Error("Test server did not bind to a TCP port"));
        return;
      }
      resolve({ server, port: address.port });
    });
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const port = Number(process.env.PORT ?? 8765);
  startTestServer(port).then(
    ({ port: boundPort }) => {
      console.log(`Test page: http://localhost:${boundPort}/test.html`);
    },
    (error) => {
      console.error(error);
      process.exitCode = 1;
    },
  );
}
