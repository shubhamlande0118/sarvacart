import pg from "pg";
import bcrypt from "bcryptjs";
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
const DEV_ONLY = process.env.NODE_ENV === "development" || process.env.ALLOW_RESET === "true";

if (!DEV_ONLY) {
  console.error("Refusing to run destructive seed in non-development environment. Set NODE_ENV=development.");
  process.exitCode = 1;
  throw new Error("Refusing to run destructive seed in non-development environment.");
}

const tablesInDependencyOrder = [
  "coupon_redemptions",
  "payments",
  "order_items",
  "orders",
  "refunds",
  "return_items",
  "returns",
  "reviews",
  "inventory_logs",
  "notifications",
  "product_variants",
  "product_images",
  "products",
  "addresses",
  "coupons",
  "password_reset_tokens",
  "email_verification_otps",
  "banners",
  "store_settings",
  "categories",
  "wishlists",
  "carts",
  "cart_items",
  "admin_audit_logs",
  "serviceable_pincodes",
  "newsletter_subscribers",
  "contact_messages",
  "support_tickets",
  "sessions",
];

// Protected tables that must NEVER be deleted by a normal seed.
// This reset script deletes everything (dev only), but seed.mjs does NOT touch these.
const PROTECTED_PRODUCTION_TABLES = new Set([
  "users",
  "orders",
  "payments",
  "products",
  "inventory_logs",
  "returns",
  "refunds",
  "addresses",
]);

async function main() {
  const pool = new Pool({ connectionString: DATABASE_URL });
  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    // Idempotent: never TRUNCATE protected production tables.
    // Only upsert reference/catalog data; leave customer & order data intact.
    console.log("Seed: clearing non-protected reference data (dev-safe reset)...");

    if (DEV_ONLY) {
      for (const table of tablesInDependencyOrder) {
        if (PROTECTED_PRODUCTION_TABLES.has(table)) {
          console.log(`  skip (protected): ${table}`);
          continue;
        }
        await client.query(`TRUNCATE TABLE ${table} RESTART IDENTITY CASCADE`);
      }
    }

    // --- Store settings (idempotent) ---
    await client.query(`
      INSERT INTO store_settings (id, store_name, support_email, support_phone, shipping_flat_rate, free_shipping_threshold, cod_enabled, gst_rate, gst_number, store_address)
      VALUES (1, 'SarvaCart', 'support@sarvacart.com', '+91 99999 99999', 49, 999, true, 18.00, '07AAAPS0000Q1ZS', 'Shiv Udyog Samuh, SarvaCart HQ, India')
      ON CONFLICT (id) DO UPDATE SET
        store_name = EXCLUDED.store_name,
        support_email = EXCLUDED.support_email,
        support_phone = EXCLUDED.support_phone,
        shipping_flat_rate = EXCLUDED.shipping_flat_rate,
        free_shipping_threshold = EXCLUDED.free_shipping_threshold,
        cod_enabled = EXCLUDED.cod_enabled,
        gst_rate = EXCLUDED.gst_rate,
        updated_at = NOW()
    `);

    function slug(s) {
      return String(s).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
    }

    const electronicsImgs = [
      "https://images.pexels.com/photos/18311089/pexels-photo-18311089.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/8251149/pexels-photo-8251149.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/5208325/pexels-photo-5208325.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/18311088/pexels-photo-18311088.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/32912307/pexels-photo-32912307.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/8251146/pexels-photo-8251146.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    ];
    const jewelleryImgs = [
      "https://images.pexels.com/photos/9430439/pexels-photo-9430439.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/27855449/pexels-photo-27855449.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/27855447/pexels-photo-27855447.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/34372562/pexels-photo-34372562.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/31459472/pexels-photo-31459472.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/7541805/pexels-photo-7541805.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    ];
    const menImgs = [
      "https://images.pexels.com/photos/11158639/pexels-photo-11158639.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/16059703/pexels-photo-16059703.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/22441317/pexels-photo-22441317.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/14941588/pexels-photo-14941588.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/19401199/pexels-photo-19401199.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/10051468/pexels-photo-10051468.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    ];
    const womenImgs = [
      "https://images.pexels.com/photos/21897141/pexels-photo-21897141.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/21897127/pexels-photo-21897127.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/21897320/pexels-photo-21897320.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/27127410/pexels-photo-27127410.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/17938771/pexels-photo-17938771.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/21897152/pexels-photo-21897152.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    ];
    const perfumeImgs = [
      "https://images.pexels.com/photos/7270663/pexels-photo-7270663.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/15096784/pexels-photo-15096784.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/37127787/pexels-photo-37127787.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/36779953/pexels-photo-36779953.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
      "https://images.pexels.com/photos/27357173/pexels-photo-27357173.jpeg?auto=compress&cs=tinysrgb&dpr=2&h=650&w=940",
    ];

    const cats = [
      { name: "Electronics", slug: "electronics", desc: "Latest gadgets and electronics", subs: ["Smartphones", "Laptops", "Headphones", "Smartwatches", "Mobile Accessories", "Home Electronics", "Gaming Accessories"] },
      { name: "Jewellery", slug: "jewellery", desc: "Elegant jewellery for every occasion", subs: ["Gold Jewellery", "Silver Jewellery", "Artificial Jewellery", "Rings", "Necklaces", "Earrings", "Bracelets"] },
      { name: "Men's Wear", slug: "mens-fashion", desc: "Style essentials for men", subs: ["T-Shirts", "Shirts", "Jeans", "Trousers", "Ethnic Wear", "Footwear", "Accessories"] },
      { name: "Ladies' Wear", slug: "womens-fashion", desc: "Trendy fashion for women", subs: ["Kurtis", "Sarees", "Dresses", "Western Wear", "Ethnic Wear", "Handbags", "Footwear"] },
      { name: "Perfumes & Fragrances", slug: "perfumes-fragrances", desc: "Signature scents and fragrances", subs: ["Men's Perfumes", "Women's Perfumes", "Unisex Perfumes", "Luxury Fragrances", "Eau de Parfum", "Eau de Toilette"] },
    ];

    const catIds = {};
    const subIds = {};
    for (const c of cats) {
      // Idempotent category upsert by slug
      let r = await client.query(`SELECT id FROM categories WHERE slug = $1`, [c.slug]);
      let catId;
      if (r.rows.length) {
        catId = r.rows[0].id;
        await client.query(`UPDATE categories SET name = $1, description = $2, is_active = true, sort_order = 0, updated_at = NOW() WHERE id = $3`, [c.name, c.desc, catId]);
      } else {
        const ins = await client.query(`INSERT INTO categories (name, slug, description, is_active, sort_order) VALUES ($1,$2,$3,true,0) RETURNING id`, [c.name, c.slug, c.desc]);
        catId = ins.rows[0].id;
      }
      catIds[c.slug] = catId;
      subIds[c.slug] = {};
      let sort = 0;
      for (const s of c.subs) {
        const sslug = slug(c.slug + "-" + s);
        let sr = await client.query(`SELECT id FROM categories WHERE slug = $1`, [sslug]);
        let subId;
        if (sr.rows.length) {
          subId = sr.rows[0].id;
          await client.query(`UPDATE categories SET name = $1, description = $2, parent_id = $3, is_active = true, sort_order = $4, updated_at = NOW() WHERE id = $5`, [s, s, catId, sort, subId]);
        } else {
          const ins = await client.query(`INSERT INTO categories (name, slug, description, parent_id, is_active, sort_order) VALUES ($1,$2,$3,$4,true,$5) RETURNING id`, [s, sslug, s, catId, sort]);
          subId = ins.rows[0].id;
        }
        subIds[c.slug][s] = subId;
        sort += 1;
      }
    }

    // Serviceable pincodes (idempotent)
    const pincodes = ["110001","110002","400001","400002","500001","500002","600001","600002","700001","700002","560001","560002","380001","380002","411001","411002"];
    for (const pc of pincodes) {
      await client.query(`
        INSERT INTO serviceable_pincodes (pincode, city, state, is_serviceable, cod_available)
        VALUES ($1,$2,$3,true,true)
        ON CONFLICT (pincode) DO UPDATE SET is_serviceable = true, cod_available = true
      `, [pc, "City", "State"]);
    }

    const products = [
      { title: "Aurora X1 5G Smartphone", brand: "Aurora", cat: "electronics", sub: "Smartphones", orig: 29999, disc: 24999, stock: 25, sku: "EL-SP-001", img: electronicsImgs[0], desc: "Powerful 5G smartphone with AMOLED display, 108MP camera, and all-day battery life.", specs: { Display: "6.7\" AMOLED", RAM: "8GB", Storage: "128GB", Battery: "5000mAh" }, hsn: "8517" },
      { title: "ProBook Air 14 Laptop", brand: "ZenByte", cat: "electronics", sub: "Laptops", orig: 69999, disc: 59999, stock: 12, sku: "EL-LP-002", img: electronicsImgs[1], desc: "Slim and lightweight laptop for work and creativity with fast SSD and long battery.", specs: { Processor: "Intel i5", RAM: "16GB", Storage: "512GB SSD", Display: "14\" FHD" }, hsn: "8471" },
      { title: "Nimbus ANC Headphones", brand: "SoundPeak", cat: "electronics", sub: "Headphones", orig: 5999, disc: 3999, stock: 40, sku: "EL-HP-003", img: electronicsImgs[4], desc: "Wireless over-ear headphones with active noise cancellation and 40-hour playtime.", specs: { Type: "Over-ear", Connectivity: "Bluetooth 5.3", Battery: "40 hrs", ANC: "Yes" }, hsn: "8518" },
      { title: "PulseFit Smartwatch", brand: "Fitron", cat: "electronics", sub: "Smartwatches", orig: 7999, disc: 5499, stock: 30, sku: "EL-SW-004", img: electronicsImgs[2], desc: "Track health, workouts, and notifications with a vibrant always-on display.", specs: { Display: "1.4\" AMOLED", Sensors: "HR/SpO2", Water: "5ATM", Battery: "10 days" }, hsn: "9102" },
      { title: "Royal Kundan Necklace Set", brand: "Sarva Jewels", cat: "jewellery", sub: "Necklaces", orig: 8999, disc: 6499, stock: 15, sku: "JW-NK-001", img: jewelleryImgs[1], desc: "Exquisite kundan-inspired necklace set perfect for weddings and festivities.", specs: { Material: "Alloy with gold plating", Occasion: "Festive", Includes: "Necklace & Earrings" }, hsn: "7113" },
      { title: "Sterling Silver Classic Ring", brand: "SilverAura", cat: "jewellery", sub: "Rings", orig: 2499, disc: 1799, stock: 35, sku: "JW-RG-002", img: jewelleryImgs[0], desc: "Elegant sterling silver ring with a timeless finish for everyday wear.", specs: { Material: "925 Silver", Finish: "Polished", Size: "Adjustable" }, hsn: "7113" },
      { title: "Pearl Drop Earrings", brand: "LuxePearl", cat: "jewellery", sub: "Earrings", orig: 1999, disc: 1299, stock: 50, sku: "JW-ER-003", img: jewelleryImgs[3], desc: "Graceful pearl drop earrings that add charm to any outfit.", specs: { Material: "Gold-plated alloy", Stone: "Pearl", Closure: "Push back" }, hsn: "7113" },
      { title: "Gold Plated Charm Bracelet", brand: "Sarva Jewels", cat: "jewellery", sub: "Bracelets", orig: 2999, disc: 2199, stock: 28, sku: "JW-BR-004", img: jewelleryImgs[5], desc: "Delicate gold-plated bracelet with minimalist charms.", specs: { Material: "Gold-plated", Length: "Adjustable", Style: "Minimal" }, hsn: "7113" },
      { title: "Classic Cotton Crew T-Shirt", brand: "UrbanMen", cat: "mens-fashion", sub: "T-Shirts", orig: 999, disc: 599, stock: 80, sku: "MN-TS-001", img: menImgs[0], desc: "Soft breathable cotton t-shirt designed for everyday comfort.", specs: { Fabric: "100% Cotton", Fit: "Regular", Sleeve: "Half" }, hsn: "6109" },
      { title: "Slim Fit Casual Shirt", brand: "NorthWeave", cat: "mens-fashion", sub: "Shirts", orig: 1999, disc: 1399, stock: 60, sku: "MN-SH-002", img: menImgs[2], desc: "Sharp slim-fit shirt suitable for office and casual outings.", specs: { Fabric: "Cotton blend", Fit: "Slim", Pattern: "Solid" }, hsn: "6205" },
      { title: "Stretch Comfort Jeans", brand: "DenimEdge", cat: "mens-fashion", sub: "Jeans", orig: 2499, disc: 1699, stock: 55, sku: "MN-JN-003", img: menImgs[5], desc: "Durable stretch denim jeans with a modern tapered fit.", specs: { Fabric: "Stretch denim", Fit: "Tapered", Rise: "Mid" }, hsn: "6203" },
      { title: "Festive Kurta Set", brand: "Ethniq", cat: "mens-fashion", sub: "Ethnic Wear", orig: 3499, disc: 2499, stock: 20, sku: "MN-ET-004", img: menImgs[4], desc: "Elegant festive kurta set crafted for celebrations and traditional events.", specs: { Fabric: "Cotton silk", Set: "Kurta & Pajama", Occasion: "Festive" }, hsn: "6205" },
      { title: "Floral Anarkali Kurti", brand: "Saanvi", cat: "womens-fashion", sub: "Kurtis", orig: 2199, disc: 1499, stock: 45, sku: "WM-KU-001", img: womenImgs[5], desc: "Beautiful floral Anarkali kurti with comfortable fit and graceful flare.", specs: { Fabric: "Rayon", Length: "Calf length", Occasion: "Casual/Festive" }, hsn: "6104" },
      { title: "Banarasi Silk Saree", brand: "Vastram", cat: "womens-fashion", sub: "Sarees", orig: 5999, disc: 4299, stock: 18, sku: "WM-SR-002", img: womenImgs[1], desc: "Rich Banarasi silk saree with intricate zari work for special occasions.", specs: { Fabric: "Silk blend", Work: "Zari", Blouse: "Included" }, hsn: "6203" },
      { title: "Chic Midi Dress", brand: "UrbanElle", cat: "womens-fashion", sub: "Dresses", orig: 2799, disc: 1899, stock: 32, sku: "WM-DR-003", img: womenImgs[0], desc: "Contemporary midi dress with flattering silhouette for day-to-evening style.", specs: { Fabric: "Poly crepe", Length: "Midi", Fit: "A-line" }, hsn: "6204" },
      { title: "Premium Leather Handbag", brand: "CarryLuxe", cat: "womens-fashion", sub: "Handbags", orig: 3999, disc: 2799, stock: 22, sku: "WM-HB-004", img: womenImgs[3], desc: "Sophisticated handbag with spacious compartments and premium finish.", specs: { Material: "Vegan leather", Closure: "Zip", Compartments: "3" }, hsn: "4202" },
      { title: "Noir Oud Eau de Parfum", brand: "Arome", cat: "perfumes-fragrances", sub: "Men's Perfumes", orig: 3499, disc: 2599, stock: 30, sku: "PF-MN-001", img: perfumeImgs[0], desc: "Bold oud fragrance with woody and spicy notes for a lasting impression.", specs: { Volume: "100ml", Type: "Eau de Parfum", Notes: "Oud, Spice, Amber" }, hsn: "3303" },
      { title: "Blossom Mist Eau de Parfum", brand: "Fiora", cat: "perfumes-fragrances", sub: "Women's Perfumes", orig: 2999, disc: 2199, stock: 34, sku: "PF-WM-002", img: perfumeImgs[2], desc: "Floral and fresh fragrance with delicate notes for everyday elegance.", specs: { Volume: "100ml", Type: "Eau de Parfum", Notes: "Jasmine, Rose, Musk" }, hsn: "3303" },
      { title: "Azure Drift Unisex Fragrance", brand: "Scentra", cat: "perfumes-fragrances", sub: "Unisex Perfumes", orig: 2799, disc: 1999, stock: 26, sku: "PF-UX-003", img: perfumeImgs[3], desc: "A clean, modern unisex scent with aquatic and citrus accords.", specs: { Volume: "100ml", Type: "Eau de Parfum", Notes: "Citrus, Marine, Cedar" }, hsn: "3303" },
      { title: "Imperial Luxe Parfum", brand: "Maison Sarva", cat: "perfumes-fragrances", sub: "Luxury Fragrances", orig: 6999, disc: 5499, stock: 14, sku: "PF-LX-004", img: perfumeImgs[4], desc: "An opulent luxury parfum crafted with rare ingredients and deep sillage.", specs: { Volume: "75ml", Type: "Parfum", Notes: "Saffron, Leather, Vanilla" }, hsn: "3303" },
    ];

    for (const p of products) {
      // Idempotent product upsert by SKU
      let pr = await client.query(`SELECT id FROM products WHERE sku = $1`, [p.sku]);
      let pid;
      if (pr.rows.length) {
        pid = pr.rows[0].id;
        await client.query(`
          UPDATE products SET title=$1, slug=$2, description=$3, brand=$4, category_id=$5, subcategory_id=$6,
            sku=$7, original_price=$8, discounted_price=$9, hsn_code=$10, is_active=true, is_featured=$11,
            highlights=$12, specifications=$13, updated_at=NOW() WHERE id=$14
        `, [p.title, slug(p.title), p.desc, p.brand, catIds[p.cat], subIds[p.cat][p.sub], p.sku, p.orig, p.disc, p.hsn, p.disc < p.orig * 0.8,
          JSON.stringify(["Trusted quality", "Fast delivery", "Easy returns"]), JSON.stringify(p.specs), pid]);
      } else {
        const ins = await client.query(`
          INSERT INTO products (title,slug,description,brand,category_id,subcategory_id,sku,original_price,discounted_price,stock,rating,rating_count,is_active,is_featured,highlights,specifications,hsn_code)
          VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,true,$13,$14,$15,$16) RETURNING id
        `, [p.title, slug(p.title), p.desc, p.brand, catIds[p.cat], subIds[p.cat][p.sub], p.sku, p.orig, p.disc, p.stock,
          (4 + Math.random() * 0.9).toFixed(1), Math.floor(20 + Math.random() * 400), p.disc < p.orig * 0.8,
          JSON.stringify(["Trusted quality", "Fast delivery", "Easy returns"]), JSON.stringify(p.specs), p.hsn]);
        pid = ins.rows[0].id;
      }

      // Idempotent main product image
      await client.query(`
        INSERT INTO product_images (product_id, url, alt, sort_order)
        VALUES ($1,$2,$3,0)
        ON CONFLICT DO NOTHING
      `, [pid, p.img, p.title]);

      // Idempotent inventory log (append-only, never delete)
      await client.query(`INSERT INTO inventory_logs (product_id, change, reason, reference_id) VALUES ($1,$2,'seed',$3)`, [pid, p.stock, "SEED"]);
    }

    // Coupons (idempotent)
    await client.query(`
      INSERT INTO coupons (code, description, discount_type, discount_value, min_order_amount, max_discount, is_active, first_order_only)
      VALUES
        ('WELCOME10','10% off on your first order','percentage',10,499,500,true,true),
        ('SAVE200','Flat ₹200 off on orders above ₹1499','fixed',200,1499,null,true,false)
      ON CONFLICT (code) DO UPDATE SET
        description = EXCLUDED.description,
        discount_type = EXCLUDED.discount_type,
        discount_value = EXCLUDED.discount_value,
        min_order_amount = EXCLUDED.min_order_amount,
        max_discount = EXCLUDED.max_discount,
        is_active = EXCLUDED.is_active,
        first_order_only = EXCLUDED.first_order_only
    `);

    // Banners (idempotent)
    await client.query(`
      INSERT INTO banners (title, subtitle, image_url, cta_text, cta_link, placement, is_active, sort_order)
      VALUES ('Festive Mega Sale','Up to 50% off on fashion, electronics and more',$1,'Shop Now','/products','home',true,1)
      ON CONFLICT DO NOTHING
    `, [electronicsImgs[3]]);

    await client.query("COMMIT");
    console.log("Seed completed (idempotent). Protected production data was NOT deleted.");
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
