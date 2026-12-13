import pg from "pg";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

// Load .env.local first (highest priority), then .env as fallback.
// dotenv does not override existing environment variables by default,
// so .env.local values are preserved when .env is loaded afterward.
dotenv.config({ path: ".env.local" });
dotenv.config({ path: ".env" });

const { Pool } = pg;

function requireEnv(name) {
  const v = process.env[name];
  if (!v || v.includes("replace-with")) {
    console.error(`Missing or placeholder env var: ${name}`);
    process.exitCode = 1;
    throw new Error(`Missing or placeholder env var: ${name}`);
  }
  return v;
}

const DATABASE_URL = requireEnv("DATABASE_URL");
const ADMIN_EMAIL = requireEnv("BOOTSTRAP_ADMIN_EMAIL").toLowerCase().trim();
const ADMIN_PASSWORD = requireEnv("BOOTSTRAP_ADMIN_PASSWORD");
const ADMIN_FULL_NAME = process.env.BOOTSTRAP_ADMIN_NAME || "SarvaCart Admin";
const ADMIN_MOBILE = process.env.BOOTSTRAP_ADMIN_MOBILE || "9999999999";

if (ADMIN_PASSWORD.length < 8) {
  console.error("BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters");
  process.exitCode = 1;
  throw new Error("Weak bootstrap password");
}

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existingResult = await client.query(`SELECT id FROM users WHERE role = 'admin' LIMIT 1`);
    if (existingResult.rows.length > 0) {
      await client.query("ROLLBACK");
      console.error("Aborted: an admin account already exists. Bootstrap is one-time only.");
      process.exitCode = 1;
      throw new Error("Admin already exists");
    }

    const userExistsResult = await client.query(`SELECT id FROM users WHERE email = $1`, [ADMIN_EMAIL]);
    if (userExistsResult.rows.length > 0) {
      await client.query("ROLLBACK");
      console.error(`Aborted: ${ADMIN_EMAIL} already exists. Use a different bootstrap email.`);
      process.exitCode = 1;
      throw new Error("Email exists");
    }

    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);
    const adminResult = await client.query(
      `INSERT INTO users (full_name, email, mobile, password_hash, role, email_verified, is_active)
       VALUES ($1,$2,$3,$4,'admin',true,true) RETURNING id, email, role`,
      [ADMIN_FULL_NAME, ADMIN_EMAIL, ADMIN_MOBILE, passwordHash]
    );

    await client.query(`INSERT INTO admin_audit_logs (admin_id, action, entity_type, entity_id, details)
      VALUES ($1,'bootstrap_admin','user',$2,$3)`,
      [adminResult.rows[0].id, adminResult.rows[0].id, JSON.stringify({ email: ADMIN_EMAIL })]
    );

    await client.query("COMMIT");
    console.log(`Bootstrap complete. Admin created: ${ADMIN_EMAIL} (id: ${adminResult.rows[0].id})`);
    console.log("Store BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD securely; do not commit them.");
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
