import { NextRequest, NextResponse } from "next/server";
import { v2 as cloudinary } from "cloudinary";
import { rateLimiters, getClientIp, getRateLimitHeaders } from "@/lib/rate-limit";
import { requireAdmin } from "@/lib/api-auth";
import { LANDING_SLOTS } from "@/lib/landing-images";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
});

function detectImageType(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | "image/avif" | "video/mp4" | "video/webm" | null {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) {
    return "image/jpeg";
  }
  if (
    buffer.length >= 8 &&
    buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47 &&
    buffer[4] === 0x0d && buffer[5] === 0x0a && buffer[6] === 0x1a && buffer[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    buffer.length >= 12 &&
    buffer.toString("ascii", 0, 4) === "RIFF" &&
    buffer.toString("ascii", 8, 12) === "WEBP"
  ) {
    return "image/webp";
  }
  if (buffer.length >= 12 && buffer.toString("ascii", 4, 8) === "ftyp") {
    const brand = buffer.toString("ascii", 8, 12);
    if (["avif", "avis", "avio"].includes(brand)) return "image/avif";
    if (["isom", "iso2", "iso5", "iso6", "mp41", "mp42", "MSNV", "dash"].includes(brand)) return "video/mp4";
  }
  // WebM/Matroska EBML header
  if (buffer.length >= 4 && buffer[0] === 0x1a && buffer[1] === 0x45 && buffer[2] === 0xdf && buffer[3] === 0xa3) {
    return "video/webm";
  }
  return null;
}

export async function POST(request: NextRequest) {
  const adminError = await requireAdmin();
  if (adminError) return adminError;

  const ip = getClientIp(request);
  const result = await rateLimiters.upload(ip);
  if (!result.allowed) {
    return NextResponse.json(
      { error: "Too many requests" },
      { status: 429, headers: getRateLimitHeaders(result, 20) }
    );
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file") as File;

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }
    const rawPublicId = formData.get("publicId");
    const landingSlot =
      typeof rawPublicId === "string"
        ? LANDING_SLOTS.find((slot) => slot.target === rawPublicId)
        : undefined;
    const allowVideo = landingSlot?.accept === "media";

    // Validate file type
    const allowedTypes = allowVideo
      ? ["image/jpeg", "image/png", "image/webp", "image/avif", "video/mp4", "video/webm"]
      : ["image/jpeg", "image/png", "image/webp", "image/avif"];
    if (!allowedTypes.includes(file.type)) {
      return NextResponse.json(
        { error: allowVideo ? "Invalid file type. Allowed: JPG, PNG, WebP, AVIF, MP4, WebM" : "Invalid file type. Allowed: JPEG, PNG, WebP, AVIF" },
        { status: 400 }
      );
    }

    // Validate file size
    const maxSize = file.type.startsWith("video/") ? 50 * 1024 * 1024 : 10 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({ error: file.type.startsWith("video/") ? "File too large. Maximum size: 50MB" : "File too large. Maximum size: 10MB" }, { status: 400 });
    }

    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const detectedType = detectImageType(buffer);
    if (!detectedType || !allowedTypes.includes(detectedType)) {
      return NextResponse.json({ error: "Invalid image content." }, { status: 400 });
    }
    if (file.type !== detectedType) {
      return NextResponse.json({ error: "File type does not match image content." }, { status: 400 });
    }

    const isVideo = detectedType.startsWith("video/");
    const uploadOptions = landingSlot
      ? isVideo
        ? {
            public_id: landingSlot.target.replace(/\.(jpg|mp4|webm)$/i, ""),
            overwrite: true,
            invalidate: true,
            resource_type: "video" as const,
          }
        : {
            public_id: landingSlot.target.replace(/\.(jpg|mp4|webm)$/i, ""),
            format: "jpg",
            overwrite: true,
            invalidate: true,
            resource_type: "image" as const,
            quality: "auto" as const,
            fetch_format: "auto" as const,
          }
      : {
          folder: "lyzane/products",
          resource_type: "image" as const,
          quality: "auto" as const,
          fetch_format: "auto" as const,
        };

    const upload = await new Promise<{ secure_url: string }>((resolve, reject) => {
      const stream = cloudinary.uploader.upload_stream(uploadOptions, (error, result) => {
        if (error) reject(error);
        else resolve(result as { secure_url: string });
      });
      stream.end(buffer);
    });

    return NextResponse.json({ url: upload.secure_url, mediaType: isVideo ? "video" : "image" }, { status: 201 });
  } catch (error) {
    console.error("Upload failed:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
