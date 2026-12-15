// Zero-install local Postgres for development (no Docker, no Neon account needed).
//   npm run db:local      -> starts Postgres on localhost:5439 and keeps running (Ctrl+C to stop)
// Data lives in backend/.pgdata and survives restarts. Delete that folder to start from scratch.
import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const databaseDir = path.resolve(here, "..", ".pgdata");
const port = Number(process.env.LOCAL_DB_PORT || 5439);
const dbName = "hospital";

const inUse = await new Promise((resolve) => {
  const probe = net.connect({ port, host: "127.0.0.1" });
  probe.once("connect", () => (probe.destroy(), resolve(true)));
  probe.once("error", () => resolve(false));
});
if (inUse) {
  console.log(`[db] Port ${port} is already in use — assuming the local database is already running; reusing it.`);
  setInterval(() => {}, 1 << 30); // stay alive so `npm run dev` keeps its other processes running
  await new Promise(() => {});
}

const pg = new EmbeddedPostgres({
  databaseDir,
  user: "postgres",
  password: "postgres",
  port,
  persistent: true,
  onLog: () => {},
  onError: (m) => /FATAL|ERROR/.test(String(m)) && console.error("[db]", String(m).trim()),
});

if (!fs.existsSync(path.join(databaseDir, "PG_VERSION"))) {
  console.log("[db] First run: creating a local Postgres cluster…");
  await pg.initialise();
}
await pg.start();
try {
  await pg.createDatabase(dbName);
  console.log(`[db] Created database "${dbName}".`);
} catch {
  /* already exists */
}
console.log(`[db] Local Postgres ready: postgresql://postgres:postgres@localhost:${port}/${dbName}`);

const stop = async () => {
  console.log("\n[db] Stopping…");
  try { await pg.stop(); } finally { process.exit(0); }
};
process.on("SIGINT", stop);
process.on("SIGTERM", stop);
setInterval(() => {}, 1 << 30); // keep the process alive
