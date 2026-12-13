import pg from "pg";
import dotenv from "dotenv";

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
const NODE_ENV = process.env.NODE_ENV || "";
const CONFIRM = process.env.CONFIRM_RESET || "";

// Safety: destructive reset only in explicit development with confirmation
if (NODE_ENV !== "development") {
  console.error("Refusing: db:reset requires NODE_ENV=development.");
  process.exitCode = 1;
  throw new Error("db:reset requires NODE_ENV=development");
}
if (CONFIRM !== "yes-i-understand-this-will-delete-all-data") {
  console.error("Refusing: db:reset requires CONFIRM_RESET=yes-i-understand-this-will-delete-all-data");
  console.error("Usage: NODE_ENV=development CONFIRM_RESET=yes-i-understand-this-will-delete-all-data npm run db:reset");
  process.exitCode = 1;
  throw new Error("db:reset missing confirmation token");
}

const tablesInDependencyOrder = [
  "coupon_redemptions", "refunds", "return_items", "returns", "order_items",
  "payments", "orders", "reviews", "inventory_logs", "notifications",
  "product_variants", "product_images", "products", "addresses", "coupons",
  "password_reset_tokens", "email_verification_otps", "banners", "store_settings",
  "categories", "wishlists", "carts", "cart_items", "admin_audit_logs",
  "serviceable_pincodes", "newsletter_subscribers", "contact_messages",
  "support_tickets", "sessions", "users",
];

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    console.log("Destructive reset: dropping all data (development only)...");
    for (const table of tablesInDependencyOrder) {
      await client.query(`TRUNCATE TABLE ${table} RESTART IDENTITY CASCADE`);
    }
    await client.query("COMMIT");
    console.log("Reset complete. All tables truncated.");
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
