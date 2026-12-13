import { NextResponse } from "next/server";
import crypto from "crypto";
import { requireAdmin } from "@/lib/auth";

export const runtime = "nodejs";

function cloudinaryConfig() {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    throw new Error("Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.");
  }
  return { cloudName, apiKey, apiSecret };
}

const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
const ALLOWED_MIMES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export async function POST(req: Request) {
  try {
    await requireAdmin();
    const { cloudName, apiKey, apiSecret } = cloudinaryConfig();

    const formData = await req.formData();
    const file = formData.get("file") as File;
    const folder = (formData.get("folder") as string) || "sarvacart/products";
    if (!file) return NextResponse.json({ error: "No file provided" }, { status: 400 });

    // Validate file type (MIME + extension)
    const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
    if (!ALLOWED_MIMES.includes(file.type) || !["jpg", "jpeg", "png", "webp"].includes(ext)) {
      return NextResponse.json({ error: "Only JPG, JPEG, PNG and WEBP images are allowed" }, { status: 400 });
    }

    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json({ error: "File too large (max 5MB)" }, { status: 400 });
    }

    // Validate actual file content by reading magic bytes
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    const header = bytes.slice(0, 4);
    let validContent = false;
    // JPEG: FF D8 FF
    if (bytes[0] === 0xFF && bytes[1] === 0xD8 && bytes[2] === 0xFF) validContent = true;
    // PNG: 89 50 4E 47
    if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4E && bytes[3] === 0x47) validContent = true;
    // WEBP: RIFF .... WEBP
    if (bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46) {
      const riff = new TextDecoder().decode(bytes.slice(0, 12));
      if (riff.includes("WEBP")) validContent = true;
    }
    if (!validContent) {
      return NextResponse.json({ error: "Invalid image file content" }, { status: 400 });
    }

    const timestamp = Math.floor(Date.now() / 1000);
    const publicId = `sarvacart/${folder}/${Date.now()}_${crypto.randomBytes(4).toString("hex")}`;
    const signature = crypto.createHmac("sha256", apiSecret)
      .update(`folder=${folder}&public_id=${publicId}&timestamp=${timestamp}`)
      .digest("hex");

    const uploadForm = new FormData();
    uploadForm.append("file", new Blob([arrayBuffer], { type: file.type }), file.name);
    uploadForm.append("api_key", apiKey);
    uploadForm.append("timestamp", String(timestamp));
    uploadForm.append("signature", signature);
    uploadForm.append("public_id", publicId);
    uploadForm.append("folder", folder);

    const uploadRes = await fetch(`https://api.cloudinary.com/v1_1/${cloudName}/image/upload`, {
      method: "POST",
      body: uploadForm,
    });
    const result = await uploadRes.json();
    if (!uploadRes.ok) {
      return NextResponse.json({ error: result.error?.message || "Cloudinary upload failed" }, { status: 502 });
    }

    return NextResponse.json({
      ok: true,
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
    });
  } catch (e: any) {
    if (e.message && e.message.includes("Cloudinary is not configured")) {
      return NextResponse.json({ error: e.message }, { status: 503 });
    }
    if (e.message && e.message.includes("Forbidden")) {
      return NextResponse.json({ error: "Admin access required" }, { status: 403 });
    }
    console.error(e);
    return NextResponse.json({ error: "Image upload failed" }, { status: 500 });
  }
}
