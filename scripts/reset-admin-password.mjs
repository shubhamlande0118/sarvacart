import pg from "pg";
import bcrypt from "bcryptjs";
import dotenv from "dotenv";

// Load .env.local first (highest priority), then .env as fallback.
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
const CONFIRM = process.env.CONFIRM_RESET || "";

if (ADMIN_PASSWORD.length < 8) {
  console.error("BOOTSTRAP_ADMIN_PASSWORD must be at least 8 characters");
  process.exitCode = 1;
  throw new Error("Weak bootstrap password");
}

if (CONFIRM !== "yes-i-understand-this-will-reset-the-admin-password") {
  console.error("Refusing: admin password reset requires explicit confirmation.");
  console.error("Usage: CONFIRM_RESET=yes-i-understand-this-will-reset-the-admin-password npm run db:reset-admin-password");
  process.exitCode = 1;
  throw new Error("db:reset-admin-password missing confirmation token");
}

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Find any existing admin account(s)
    const existing = await client.query(`SELECT id, email, role, email_verified, is_active FROM users WHERE role = 'admin' LIMIT 1`);
    if (existing.rows.length === 0) {
      await client.query("ROLLBACK");
      console.error("No admin account exists. Run npm run db:bootstrap-admin to create one first.");
      process.exitCode = 1;
      throw new Error("No admin account found");
    }

    const admin = existing.rows[0];
    const emailChanged = admin.email !== ADMIN_EMAIL;

    // Hash the new password with the same algorithm as the login implementation (bcryptjs, salt 12)
    const passwordHash = await bcrypt.hash(ADMIN_PASSWORD, 12);

    // Update the admin's email (if changed), full name, mobile, and password hash
    const updateResult = await client.query(
      `UPDATE users
       SET email = $1, full_name = $2, mobile = $3, password_hash = $4, email_verified = true, is_active = true, updated_at = NOW()
       WHERE id = $5
       RETURNING id, email, role`,
      [ADMIN_EMAIL, ADMIN_FULL_NAME, ADMIN_MOBILE, passwordHash, admin.id]
    );

    // Record the password reset in the audit trail
    await client.query(
      `INSERT INTO admin_audit_logs (admin_id, action, entity_type, entity_id, details)
       VALUES ($1,'reset_admin_password','user',$2,$3)`,
      [admin.id, admin.id, JSON.stringify({ emailChanged: emailChanged, newEmail: ADMIN_EMAIL })]
    );

    await client.query("COMMIT");
    console.log(`Admin password reset complete.`);
    console.log(`  Admin ID: ${updateResult.rows[0].id}`);
    console.log(`  Email: ${updateResult.rows[0].email}`);
    console.log(`  Role: ${updateResult.rows[0].role}`);
    if (emailChanged) {
      console.log(`  Email was changed from ${admin.email} to ${ADMIN_EMAIL}`);
    }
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
