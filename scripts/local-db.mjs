/**
 * Local PostgreSQL for development.
 *
 * Downloads nothing at runtime: the PostgreSQL binaries come from the
 * `embedded-postgres` npm package. Data is stored in `.pgdata/` so it
 * survives restarts.
 *
 * Usage:  npm run db:local
 * Then:   npm run db:push && npm run db:seed && npm run dev
 */
import EmbeddedPostgres from "embedded-postgres";
import fs from "node:fs";
import path from "node:path";

const DATA_DIR = path.join(process.cwd(), ".pgdata");
const PORT = Number(process.env.LOCAL_DB_PORT || 5433);
const USER = process.env.LOCAL_DB_USER || "postgres";
const PASSWORD = process.env.LOCAL_DB_PASSWORD || "postgres";
const DATABASE = process.env.LOCAL_DB_NAME || "linkscope";

const pg = new EmbeddedPostgres({
  databaseDir: DATA_DIR,
  user: USER,
  password: PASSWORD,
  port: PORT,
  persistent: true,
  // npm may skip the platform package's post-install symlink script.
  autoRehydrateSymlinks: true,
  onLog: (message) => console.log(message.toString().trimEnd()),
  onError: (error) => console.error(error),
});

async function main() {
  const alreadyInitialised = fs.existsSync(path.join(DATA_DIR, "PG_VERSION"));

  if (!alreadyInitialised) {
    console.log(`Initialising PostgreSQL data directory at ${DATA_DIR} ...`);
    await pg.initialise();
  }

  console.log(`Starting PostgreSQL on port ${PORT} ...`);
  await pg.start();

  try {
    await pg.createDatabase(DATABASE);
    console.log(`Created database "${DATABASE}".`);
  } catch (error) {
    if (!/already exists/i.test(String(error?.message || error))) {
      throw error;
    }
    console.log(`Database "${DATABASE}" already exists.`);
  }

  console.log("");
  console.log("PostgreSQL is running. Connection string:");
  console.log(
    `  postgresql://${USER}:${PASSWORD}@localhost:${PORT}/${DATABASE}?schema=public`
  );
  console.log("");
  console.log("Press Ctrl+C to stop.");

  const shutdown = async () => {
    try {
      await pg.stop();
    } finally {
      process.exit(0);
    }
  };

  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch(async (error) => {
  console.error("Failed to start local PostgreSQL:", error);
  try {
    await pg.stop();
  } catch {
    // ignore
  }
  process.exit(1);
});
