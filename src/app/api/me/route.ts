import { NextRequest } from "next/server";
import bcrypt from "bcryptjs";
import { db } from "@/lib/db";
import { ok, fail } from "@/lib/api-response";
import { requireUser } from "@/lib/auth-guard";

const IMAGE_DATA_URL = /^data:image\/(png|jpeg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const MAX_IMAGE_BYTES = 1_600_000;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

/**
 * Validate an avatar data URL: allowed raster formats only (no SVG, which
 * can carry script), bounded size, and magic bytes matching the declared
 * mime type.
 */
function isValidImage(value: unknown): boolean {
  if (value === null) return true;
  if (typeof value !== "string") return false;
  if (!IMAGE_DATA_URL.test(value)) return false;
  try {
    const b64 = value.slice(value.indexOf(",") + 1);
    const buf = Buffer.from(b64, "base64");
    if (buf.length < 8 || buf.length > MAX_IMAGE_BYTES) return false;
    const mime = value.slice(5, value.indexOf(";"));
    if (mime === "image/png") return buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47;
    if (mime === "image/jpeg") return buf[0] === 0xff && buf[1] === 0xd8;
    if (mime === "image/gif") return buf.toString("ascii", 0, 3) === "GIF";
    if (mime === "image/webp") return buf.toString("ascii", 0, 4) === "RIFF" && buf.toString("ascii", 8, 12) === "WEBP";
    return false;
  } catch {
    return false;
  }
}

const PROFILE_SELECT = {
  id: true,
  name: true,
  email: true,
  role: true,
  bio: true,
  image: true,
  accentColor: true,
} as const;

export async function GET() {
  const { error, user } = await requireUser();
  if (error) return error;
  const me = await db.user.findUnique({ where: { id: user.id }, select: PROFILE_SELECT });
  return ok(me);
}

export async function PATCH(req: NextRequest) {
  const { error, user } = await requireUser();
  if (error) return error;
  const contentLength = Number(req.headers.get("content-length") || 0);
  if (contentLength > 2_500_000) return fail("Request too large", 413, "PAYLOAD_TOO_LARGE");
  let body: Record<string, unknown>;
  try {
    body = await req.json();
    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return fail("Invalid input", 400, "VALIDATION_ERROR");
    }
  } catch {
    return fail("Invalid input", 400, "VALIDATION_ERROR");
  }
  const data: { name?: string; bio?: string | null; image?: string | null; accentColor?: string | null; passwordHash?: string } = {};

  if ("name" in body) {
    if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.length > 60) {
      return fail("Invalid name", 400, "VALIDATION_ERROR");
    }
    data.name = body.name.trim();
  }
  if (typeof body.bio === "string" || body.bio === null) data.bio = body.bio ? body.bio.slice(0, 300) : null;

  if ("image" in body) {
    if (!isValidImage(body.image)) return fail("Invalid image", 400, "VALIDATION_ERROR");
    data.image = typeof body.image === "string" ? body.image : null;
  }

  if ("accentColor" in body) {
    if (body.accentColor === null) {
      data.accentColor = null;
    } else if (typeof body.accentColor === "string" && HEX_COLOR.test(body.accentColor)) {
      data.accentColor = body.accentColor.toLowerCase();
    } else {
      return fail("Invalid color", 400, "VALIDATION_ERROR");
    }
  }

  if ("password" in body) {
    if (typeof body.password !== "string" || body.password.length < 8 || Buffer.byteLength(body.password, "utf8") > 72) {
      return fail("Password must be at least 8 characters and no more than 72 UTF-8 bytes", 400, "VALIDATION_ERROR");
    }
    data.passwordHash = await bcrypt.hash(body.password, 12);
  }

  const me = await db.user.update({ where: { id: user.id }, data, select: PROFILE_SELECT });
  return ok(me);
}
