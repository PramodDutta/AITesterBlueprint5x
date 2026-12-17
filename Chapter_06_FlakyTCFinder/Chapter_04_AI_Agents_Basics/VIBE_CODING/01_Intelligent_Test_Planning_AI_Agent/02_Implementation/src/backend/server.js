import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import app from "./app.js";

const here = path.dirname(fileURLToPath(import.meta.url));
const implementationRoot = path.resolve(here, "../..");
const port = Number(process.env.PORT) || 3000;
const server = express();

server.use(app);

if (process.argv.includes("--dev")) {
  const { createServer } = await import("vite");
  const vite = await createServer({
    configFile: path.resolve(implementationRoot, "vite.config.js"),
    server: { middlewareMode: true },
    appType: "spa"
  });
  server.use(vite.middlewares);
} else {
  const publicDirectory = path.resolve(implementationRoot, "public");
  server.use(express.static(publicDirectory));
  server.get("*path", (_request, response) => response.sendFile(path.join(publicDirectory, "index.html")));
}

server.listen(port, "127.0.0.1", () => {
  console.log(`Test Plan Creator running at http://localhost:${port}`);
});
