import { NextRequest, NextResponse } from "next/server";
import { requireUserProfile } from "@/lib/user";
import {
  getAllSecretStatuses,
  setSystemSecret,
  deleteSystemSecret,
  SYSTEM_SECRET_KEYS,
  type SystemSecretKey,
} from "@/lib/system-secrets";

async function authorize() {
  try {
    await requireUserProfile();
  } catch {
    return false;
  }
  return true;
}

export async function GET() {
  if (!(await authorize())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }
  const statuses = await getAllSecretStatuses();
  return NextResponse.json(statuses);
}

export async function POST(req: NextRequest) {
  if (!(await authorize())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  let body: { key?: unknown; value?: unknown };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON body" }, { status: 400 });
  }

  const key = typeof body.key === "string" ? body.key : "";
  const value = typeof body.value === "string" ? body.value.trim() : "";

  if (!SYSTEM_SECRET_KEYS.includes(key as SystemSecretKey)) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }
  if (!value) {
    return NextResponse.json({ error: "value is required" }, { status: 400 });
  }

  await setSystemSecret(key as SystemSecretKey, value);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  if (!(await authorize())) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const key = req.nextUrl.searchParams.get("key") ?? "";
  if (!SYSTEM_SECRET_KEYS.includes(key as SystemSecretKey)) {
    return NextResponse.json({ error: "Invalid key" }, { status: 400 });
  }

  await deleteSystemSecret(key as SystemSecretKey);
  return NextResponse.json({ ok: true });
}
