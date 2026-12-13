import { describe, it } from "node:test";
import assert from "node:assert";
import { formatINR, slugify, calcDiscountPercent } from "./utils.ts";

describe("utils", () => {
  it("formatINR formats currency", () => {
    assert.strictEqual(formatINR(1000), "₹1,000");
    assert.strictEqual(formatINR("2500"), "₹2,500");
    assert.strictEqual(formatINR(0), "₹0");
  });

  it("slugify produces url-safe slugs", () => {
    assert.strictEqual(slugify("Aurora X1 5G Smartphone"), "aurora-x1-5g-smartphone");
    assert.strictEqual(slugify("  Men's Wear  "), "men-s-wear");
  });

  it("calcDiscountPercent computes discount", () => {
    assert.strictEqual(calcDiscountPercent(100, 80), 20);
    assert.strictEqual(calcDiscountPercent(100, 100), 0);
    assert.strictEqual(calcDiscountPercent(0, 50), 0);
  });
});
