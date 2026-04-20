import "server-only";
import { db } from "@/lib/db";

export type SystemSecretKey =
  | "ELEVENLABS_API_KEY"
  | "USER_SECRET_ENCRYPTION_KEY"
  | "GOOGLE_APPLICATION_CREDENTIALS_JSON";

export const SYSTEM_SECRET_KEYS: SystemSecretKey[] = [
  "ELEVENLABS_API_KEY",
  "USER_SECRET_ENCRYPTION_KEY",
  "GOOGLE_APPLICATION_CREDENTIALS_JSON",
];

/**
 * Read a system secret. Env var takes priority over DB.
 */
export async function getSystemSecret(key: SystemSecretKey): Promise<string | null> {
  const envVal = process.env[key];
  if (envVal) return envVal;
  const record = await db.systemSecret.findUnique({ where: { key } });
  return record?.value ?? null;
}

export async function setSystemSecret(key: SystemSecretKey, value: string): Promise<void> {
  await db.systemSecret.upsert({
    where: { key },
    create: { key, value },
    update: { value },
  });
}

export async function deleteSystemSecret(key: SystemSecretKey): Promise<void> {
  await db.systemSecret.deleteMany({ where: { key } });
}

export type SecretSource = "env" | "db" | "unset";

export interface SecretStatus {
  set: boolean;
  source: SecretSource;
}

export async function getAllSecretStatuses(): Promise<
  Record<SystemSecretKey, SecretStatus>
> {
  const dbRecords = await db.systemSecret.findMany({
    where: { key: { in: SYSTEM_SECRET_KEYS } },
    select: { key: true },
  });
  const dbKeys = new Set(dbRecords.map((r) => r.key));

  return Object.fromEntries(
    SYSTEM_SECRET_KEYS.map((k) => {
      const source: SecretSource = process.env[k]
        ? "env"
        : dbKeys.has(k)
        ? "db"
        : "unset";
      return [k, { set: source !== "unset", source }];
    })
  ) as Record<SystemSecretKey, SecretStatus>;
}
