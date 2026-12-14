// Sandbox-only helper: starts an embedded PostgreSQL instance for local dev.
// NOT part of the shipped app — on Render you use a managed Postgres via DATABASE_URL.
import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import path from "node:path";

const dataDir = path.join(process.cwd(), "pgdata");
const PG_USER = process.env.PG_USER || "nova";
const PG_PASS = process.env.PG_PASS || "nova";
const PG_PORT = Number(process.env.PG_PORT || 5432);
const DB_NAME = process.env.PG_DB || "nova";

async function main() {
  const firstRun = !fs.existsSync(path.join(dataDir, "PG_VERSION"));
  const pg = new EmbeddedPostgres({
    databaseDir: dataDir,
    user: PG_USER,
    password: PG_PASS,
    port: PG_PORT,
    persistent: true,
  });

  if (firstRun) {
    console.log("[db] initialising cluster...");
    await pg.initialise();
  }
  console.log("[db] starting postgres...");
  await pg.start();
  try {
    await pg.createDatabase(DB_NAME);
    console.log(`[db] created database ${DB_NAME}`);
  } catch {
    console.log(`[db] database ${DB_NAME} already exists`);
  }
  console.log(`[db] ready on port ${PG_PORT}`);
  // keep process alive
  setInterval(() => {}, 1 << 30);
}

main().catch((err) => {
  console.error("[db] fatal:", err);
  process.exit(1);
});
