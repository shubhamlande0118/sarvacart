import pg from "pg";
import dotenv from "dotenv";
import path from "path";
import fs from "fs";

// Load .env.local first (highest priority), then .env as fallback.
// dotenv does not override existing environment variables by default,
// so .env.local values are preserved when .env is loaded afterward.
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const { Pool } = pg;

function requireEnv(name) {
  const v = process.env[name];
  if (!v) {
    console.error(`Missing required env var: ${name}`);
    process.exitCode = 1;
    throw new Error(`Missing required env var: ${name}`);
  }
  return v;
}

const DATABASE_URL = requireEnv("DATABASE_URL");
const MIGRATIONS_DIR = path.resolve(process.cwd(), "migrations");

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    await client.query(`
      CREATE TABLE IF NOT EXISTS schema_migrations (
        id SERIAL PRIMARY KEY,
        filename VARCHAR(255) NOT NULL UNIQUE,
        applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      )
    `);

    const appliedResult = await client.query(`SELECT filename FROM schema_migrations`);
    const appliedSet = new Set(appliedResult.rows.map(r => r.filename));

    const files = fs.readdirSync(MIGRATIONS_DIR).filter(f => f.endsWith(".sql")).sort();

    if (files.length === 0) {
      console.log("No migration files found in ./migrations");
      await client.query("COMMIT");
      return;
    }

    for (const file of files) {
      if (appliedSet.has(file)) {
        console.log(`  skip (already applied): ${file}`);
        continue;
      }
      const sql = fs.readFileSync(path.join(MIGRATIONS_DIR, file), "utf8");
      console.log(`  applying: ${file}`);
      await client.query(sql);
      await client.query(`INSERT INTO schema_migrations (filename) VALUES ($1)`, [file]);
    }

    await client.query("COMMIT");
    console.log("Migrations applied successfully.");
  } catch (e) {
    await client.query("ROLLBACK");
    console.error(e);
    process.exitCode = 1;
  } finally {
    client.release();
    await pool.end();
  }
}

main();
