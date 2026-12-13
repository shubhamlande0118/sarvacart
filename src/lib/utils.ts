export function formatINR(amount: number | string) {
  const n = typeof amount === "string" ? Number(amount) : amount;
  return new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);
}

export function slugify(input: string) {
  return input.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export function calcDiscountPercent(original: number, discounted: number) {
  if (!original || original <= discounted) return 0;
  return Math.round(((original - discounted) / original) * 100);
}
