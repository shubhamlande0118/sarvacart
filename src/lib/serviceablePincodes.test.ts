import { describe, it, after } from "node:test";
import assert from "node:assert";
import pg from "pg";

const { Pool } = pg;

/**
 * PIN format validation regex (same as used in addressSchema and order API)
 */
function isValidPinFormat(pincode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pincode.trim());
}

/**
 * Check if a PIN code is serviceable by querying the database.
 */
async function isServiceable(pool: pg.Pool, pincode: string): Promise<{ serviceable: boolean; codAvailable: boolean } | null> {
  const client = await pool.connect();
  try {
    const result = await client.query(
      "SELECT is_serviceable AS \"isServiceable\", cod_available AS \"codAvailable\" FROM serviceable_pincodes WHERE pincode = $1 LIMIT 1",
      [pincode.trim()]
    );
    if (result.rows.length === 0) return null;
    return result.rows[0];
  } finally {
    client.release();
  }
}

describe("Serviceable PIN Code Validation", () => {
  describe("PIN format validation", () => {
    it("accepts valid 6-digit Indian PIN codes starting with 1-9", () => {
      assert.strictEqual(isValidPinFormat("110001"), true);
      assert.strictEqual(isValidPinFormat("400001"), true);
      assert.strictEqual(isValidPinFormat("500001"), true);
      assert.strictEqual(isValidPinFormat("900001"), true);
    });

    it("rejects PIN codes starting with 0", () => {
      assert.strictEqual(isValidPinFormat("010001"), false);
      assert.strictEqual(isValidPinFormat("000000"), false);
    });

    it("rejects PIN codes with fewer than 6 digits", () => {
      assert.strictEqual(isValidPinFormat("12345"), false);
      assert.strictEqual(isValidPinFormat("1"), false);
    });

    it("rejects PIN codes with more than 6 digits", () => {
      assert.strictEqual(isValidPinFormat("1234567"), false);
      assert.strictEqual(isValidPinFormat("1100011"), false);
    });

    it("rejects non-numeric PIN codes", () => {
      assert.strictEqual(isValidPinFormat("abcdef"), false);
      assert.strictEqual(isValidPinFormat("1100a1"), false);
    });

    it("rejects empty strings", () => {
      assert.strictEqual(isValidPinFormat(""), false);
    });

    it("trims whitespace before validation", () => {
      assert.strictEqual(isValidPinFormat(" 110001 "), true);
      assert.strictEqual(isValidPinFormat(" 400001"), true);
    });
  });

  describe("Database serviceability lookup", () => {
    const DATABASE_URL = process.env.DATABASE_URL;
    if (!DATABASE_URL) {
      it.skip("skips database tests when DATABASE_URL is not set", () => {});
    } else {
      let pool: pg.Pool;

      it("connects to the database", () => {
        pool = new Pool({ connectionString: DATABASE_URL });
        assert.ok(pool);
      });

      it("returns serviceable for seeded serviceable PIN codes", async () => {
        const result = await isServiceable(pool, "110001");
        assert.ok(result, "PIN 110001 should exist in serviceable_pincodes");
        assert.strictEqual(result.serviceable, true);
      });

      it("returns non-serviceable for inactive PIN codes", async () => {
        // First check what PIN codes exist
        const client = await pool.connect();
        try {
          const inactiveResult = await client.query(
            "SELECT pincode FROM serviceable_pincodes WHERE is_serviceable = false LIMIT 1"
          );
          if (inactiveResult.rows.length > 0) {
            const result = await isServiceable(pool, inactiveResult.rows[0].pincode);
            assert.ok(result);
            assert.strictEqual(result.serviceable, false);
          } else {
            // No inactive PIN codes exist - test passes vacuously
            assert.ok(true, "No inactive PIN codes in database to test");
          }
        } finally {
          client.release();
        }
      });

      it("returns null for PIN codes not in the database", async () => {
        const result = await isServiceable(pool, "999999");
        assert.strictEqual(result, null);
      });

      it("trims whitespace before database lookup", async () => {
        const result = await isServiceable(pool, " 110001 ");
        assert.ok(result);
        assert.strictEqual(result.serviceable, true);
      });

      after(async () => {
        await pool.end();
      });
    }
  });
});
