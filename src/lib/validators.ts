import { z } from "zod";

export const registerSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required").max(120),
  email: z.string().trim().toLowerCase().email("Valid email is required"),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  password: z.string().min(8, "Password must be at least 8 characters"),
  confirmPassword: z.string(),
  acceptTerms: z.boolean().refine((v) => v === true, { message: "You must accept the terms" }),
}).refine((d) => d.password === d.confirmPassword, { message: "Passwords do not match", path: ["confirmPassword"] });

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  password: z.string().min(1),
});

export const otpSchema = z.object({
  email: z.string().trim().toLowerCase().email(),
  otp: z.string().regex(/^\d{6}$/, "OTP must be 6 digits"),
});

export const addressSchema = z.object({
  fullName: z.string().trim().min(1, "Full name is required"),
  mobile: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  alternateMobile: z.string().trim().optional().or(z.literal("")).refine((v) => !v || /^[6-9]\d{9}$/.test(v), "Alternate mobile must be a valid 10-digit number"),
  house: z.string().trim().min(1, "House/Flat/Building number is required"),
  street: z.string().trim().min(1, "Street/Area is required"),
  landmark: z.string().trim().optional().or(z.literal("")),
  city: z.string().trim().min(1, "City is required"),
  district: z.string().trim().min(1, "District is required"),
  state: z.string().trim().min(1, "State is required"),
  country: z.string().trim().min(1).default("India"),
  pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, "PIN code must be a valid 6-digit Indian PIN"),
  addressType: z.enum(["Home", "Work", "Other"]).default("Home"),
  isDefault: z.boolean().optional(),
});

export function normalizeAddressInput(input: any) {
  const clean = (v: any) => typeof v === "string" ? v.trim().replace(/\s+/g, " ") : v;
  return {
    ...input,
    fullName: clean(input.fullName),
    mobile: clean(input.mobile),
    alternateMobile: clean(input.alternateMobile) || undefined,
    house: clean(input.house),
    street: clean(input.street),
    landmark: clean(input.landmark) || undefined,
    city: clean(input.city),
    district: clean(input.district),
    state: clean(input.state),
    country: clean(input.country) || "India",
    pincode: clean(input.pincode),
    addressType: input.addressType || "Home",
  };
}
