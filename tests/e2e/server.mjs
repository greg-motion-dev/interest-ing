// Builds and serves the app against a throwaway database and a fake AI key.
// Real environment variables win over .env.local, so real data is never touched.
import { spawn, spawnSync } from "node:child_process";
import { MongoMemoryServer } from "mongodb-memory-server";

const mongo = await MongoMemoryServer.create();
const next = "node_modules/next/dist/bin/next";
const options = {
  stdio: "inherit",
  env: {
    ...process.env,
    MONGODB_URI: mongo.getUri(),
    GOOGLE_GENERATIVE_AI_API_KEY: "test",
  },
};

const build = spawnSync(process.execPath, [next, "build"], options);
if (build.status !== 0) {
  await mongo.stop();
  process.exit(1);
}

const server = spawn(
  process.execPath,
  [next, "start", "-p", process.env.PORT],
  options,
);
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => server.kill());
}
server.on("exit", async (code) => {
  await mongo.stop();
  process.exit(code ?? 0);
});
