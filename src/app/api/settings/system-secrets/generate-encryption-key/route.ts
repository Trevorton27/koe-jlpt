import { NextResponse } from "next/server";
import crypto from "node:crypto";
import { requireUserProfile } from "@/lib/user";
import { setSystemSecret } from "@/lib/system-secrets";

export async function POST() {
  try {
    await requireUserProfile();
  } catch {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Generate a cryptographically random 32-byte key encoded as base64
  const key = crypto.randomBytes(32).toString("base64");
  await setSystemSecret("USER_SECRET_ENCRYPTION_KEY", key);

  return NextResponse.json({ ok: true, key });
}
