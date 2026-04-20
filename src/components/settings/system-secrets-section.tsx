"use client";

import { useCallback, useEffect, useState } from "react";
import { Eye, EyeOff, HelpCircle, RefreshCw, Trash2, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardTitle, CardDescription } from "@/components/ui/card";

type SecretKey =
  | "ELEVENLABS_API_KEY"
  | "USER_SECRET_ENCRYPTION_KEY"
  | "GOOGLE_APPLICATION_CREDENTIALS_JSON";

type SecretSource = "env" | "db" | "unset";

interface SecretStatus {
  set: boolean;
  source: SecretSource;
}

type Statuses = Record<SecretKey, SecretStatus>;

// ── Modal content definitions ─────────────────────────────────────────────────

interface ModalInfo {
  title: string;
  body: React.ReactNode;
}

const MODAL_CONTENT: Record<SecretKey, ModalInfo> = {
  ELEVENLABS_API_KEY: {
    title: "ElevenLabs API Key (Server Default)",
    body: (
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        <p>
          This is the <strong className="text-foreground">server-level</strong> ElevenLabs
          API key used as the app's default for text-to-speech and voice features. It applies
          when a user has not connected their own personal key.
        </p>
        <p className="font-medium text-foreground">How to get your key:</p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>
            Go to{" "}
            <span className="font-mono text-xs bg-surface-hover px-1 rounded">
              elevenlabs.io
            </span>{" "}
            and sign in or create a free account.
          </li>
          <li>
            Click your avatar in the top-right corner and select{" "}
            <strong className="text-foreground">Profile + API key</strong>.
          </li>
          <li>
            Under <strong className="text-foreground">API Keys</strong>, click{" "}
            <strong className="text-foreground">Create new secret key</strong>.
          </li>
          <li>
            Copy the key — it starts with <code className="text-xs">sk_</code>.
          </li>
        </ol>
        <p className="text-xs text-amber-700 bg-amber-50 rounded-md px-3 py-2">
          The free tier includes 10,000 characters/month. The key needs at least the{" "}
          <code>text_to_speech</code> permission.
        </p>
      </div>
    ),
  },
  USER_SECRET_ENCRYPTION_KEY: {
    title: "User Secret Encryption Key",
    body: (
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        <p>
          This is the <strong className="text-foreground">master AES-256 encryption key</strong>{" "}
          that protects all user API keys stored in the database. It must decode to exactly 32
          bytes (base64, hex, or a 32-character UTF-8 string are all accepted).
        </p>
        <p className="font-medium text-foreground">How to set it up:</p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>
            Click <strong className="text-foreground">Generate</strong> to create a secure
            random 32-byte key. It will be saved automatically.
          </li>
          <li>
            Alternatively, generate one yourself with:{" "}
            <code className="text-xs bg-surface-hover px-1 rounded">
              openssl rand -base64 32
            </code>
          </li>
          <li>
            For best security, also copy the key to your{" "}
            <code className="text-xs bg-surface-hover px-1 rounded">.env</code> file as{" "}
            <code className="text-xs bg-surface-hover px-1 rounded">
              USER_SECRET_ENCRYPTION_KEY=...
            </code>{" "}
            — env vars take priority over the database value.
          </li>
        </ol>
        <p className="text-xs text-red-700 bg-red-50 rounded-md px-3 py-2">
          <strong>Warning:</strong> Changing this key will invalidate all existing encrypted
          user API keys. Any users who have connected ElevenLabs will need to reconnect after
          the key is changed.
        </p>
      </div>
    ),
  },
  GOOGLE_APPLICATION_CREDENTIALS_JSON: {
    title: "Google Cloud Credentials (Speech-to-Text)",
    body: (
      <div className="space-y-3 text-sm leading-relaxed text-muted">
        <p>
          A <strong className="text-foreground">base64-encoded</strong> Google Cloud service
          account JSON key. This is required for the pronunciation practice feature, which
          uses Google Cloud Speech-to-Text to evaluate spoken Japanese.
        </p>
        <p className="font-medium text-foreground">How to get your credentials:</p>
        <ol className="list-decimal pl-5 space-y-1.5">
          <li>
            Go to{" "}
            <span className="font-mono text-xs bg-surface-hover px-1 rounded">
              console.cloud.google.com
            </span>{" "}
            and open or create a project.
          </li>
          <li>
            Navigate to <strong className="text-foreground">APIs & Services → Library</strong>{" "}
            and enable the{" "}
            <strong className="text-foreground">Cloud Speech-to-Text API</strong>.
          </li>
          <li>
            Go to <strong className="text-foreground">IAM & Admin → Service Accounts</strong>,
            create a new service account, and grant it the{" "}
            <strong className="text-foreground">Cloud Speech Client</strong> role.
          </li>
          <li>
            Click the service account → <strong className="text-foreground">Keys</strong> →{" "}
            <strong className="text-foreground">Add Key → Create new key → JSON</strong>.
            Download the file.
          </li>
          <li>
            Base64-encode the file and paste the result here:
            <code className="block text-xs bg-surface-hover px-2 py-1 rounded mt-1">
              base64 -w 0 your-key-file.json
            </code>
          </li>
        </ol>
        <p className="text-xs text-amber-700 bg-amber-50 rounded-md px-3 py-2">
          Google Cloud offers a free tier with 60 minutes/month of speech recognition.
        </p>
      </div>
    ),
  },
};

// ── SecretInfoModal ───────────────────────────────────────────────────────────

function SecretInfoModal({
  secretKey,
  onClose,
}: {
  secretKey: SecretKey;
  onClose: () => void;
}) {
  const { title, body } = MODAL_CONTENT[secretKey];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-lg max-h-[85vh] overflow-y-auto rounded-xl border border-border bg-surface p-6 shadow-2xl">
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-lg p-1 text-muted hover:text-foreground hover:bg-surface-hover transition-colors"
        >
          <X className="h-5 w-5" />
        </button>
        <h2 className="text-lg font-semibold mb-4 pr-8">{title}</h2>
        {body}
        <button
          onClick={onClose}
          className="mt-6 w-full rounded-lg bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary-dark transition-colors"
        >
          Got it
        </button>
      </div>
    </div>
  );
}

// ── SourceBadge ───────────────────────────────────────────────────────────────

function SourceBadge({ source }: { source: SecretSource }) {
  if (source === "env") {
    return (
      <span className="rounded-full bg-sky-100 px-2.5 py-0.5 text-xs font-medium text-sky-700">
        Set via env
      </span>
    );
  }
  if (source === "db") {
    return (
      <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-medium text-emerald-700">
        Set
      </span>
    );
  }
  return (
    <span className="rounded-full bg-surface-hover px-2.5 py-0.5 text-xs font-medium text-muted">
      Not set
    </span>
  );
}

// ── SecretField ───────────────────────────────────────────────────────────────

const LABELS: Record<SecretKey, string> = {
  ELEVENLABS_API_KEY: "ElevenLabs API Key",
  USER_SECRET_ENCRYPTION_KEY: "Encryption Key",
  GOOGLE_APPLICATION_CREDENTIALS_JSON: "Google Credentials JSON (base64)",
};

const PLACEHOLDERS: Record<SecretKey, string> = {
  ELEVENLABS_API_KEY: "sk_...",
  USER_SECRET_ENCRYPTION_KEY: "base64-encoded 32-byte key",
  GOOGLE_APPLICATION_CREDENTIALS_JSON: "base64-encoded service account JSON",
};

function SecretField({
  secretKey,
  status,
  onSaved,
}: {
  secretKey: SecretKey;
  status: SecretStatus;
  onSaved: () => void;
}) {
  const [value, setValue] = useState("");
  const [showValue, setShowValue] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [generatedKey, setGeneratedKey] = useState<string | null>(null);

  const isEncryptionKey = secretKey === "USER_SECRET_ENCRYPTION_KEY";
  const isLong = secretKey === "GOOGLE_APPLICATION_CREDENTIALS_JSON";
  const envLocked = status.source === "env";

  async function handleSave() {
    setSaving(true);
    setError(null);
    setMessage(null);
    setGeneratedKey(null);
    try {
      const res = await fetch("/api/settings/system-secrets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key: secretKey, value }),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to save");
      } else {
        setValue("");
        setMessage("Saved");
        onSaved();
      }
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError(null);
    setMessage(null);
    setGeneratedKey(null);
    try {
      const res = await fetch(
        `/api/settings/system-secrets?key=${encodeURIComponent(secretKey)}`,
        { method: "DELETE" }
      );
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        setError(data.error || "Failed to delete");
      } else {
        setMessage("Removed");
        onSaved();
      }
    } catch {
      setError("Network error");
    } finally {
      setDeleting(false);
    }
  }

  async function handleGenerate() {
    setGenerating(true);
    setError(null);
    setMessage(null);
    setGeneratedKey(null);
    try {
      const res = await fetch(
        "/api/settings/system-secrets/generate-encryption-key",
        { method: "POST" }
      );
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Failed to generate key");
      } else {
        setGeneratedKey(data.key as string);
        setMessage("Key generated and saved");
        onSaved();
      }
    } catch {
      setError("Network error");
    } finally {
      setGenerating(false);
    }
  }

  return (
    <>
      <div className="space-y-2">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <div className="flex items-center gap-2 flex-wrap">
            <label className="text-sm font-medium">{LABELS[secretKey]}</label>
            <SourceBadge source={status.source} />
          </div>
          <button
            onClick={() => setModalOpen(true)}
            className="inline-flex items-center gap-1 text-xs text-primary hover:text-primary-dark transition-colors"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            What&apos;s this?
          </button>
        </div>

        {envLocked ? (
          <p className="text-xs text-muted">
            This value is set via an environment variable and cannot be changed here.
          </p>
        ) : (
          <>
            {isEncryptionKey && status.set && (
              <p className="text-xs text-amber-700 bg-amber-50 rounded-md px-3 py-2">
                A key is already set. Changing it will invalidate all stored user API keys.
              </p>
            )}

            <div className="relative">
              {isLong ? (
                <textarea
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={PLACEHOLDERS[secretKey]}
                  rows={3}
                  spellCheck={false}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 text-sm font-mono focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30 resize-none"
                />
              ) : (
                <input
                  type={showValue ? "text" : "password"}
                  autoComplete="off"
                  spellCheck={false}
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  placeholder={PLACEHOLDERS[secretKey]}
                  className="w-full rounded-lg border border-border bg-surface px-3 py-2 pr-10 text-sm focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/30"
                />
              )}
              {!isLong && (
                <button
                  type="button"
                  onClick={() => setShowValue(!showValue)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted hover:text-foreground transition-colors"
                  tabIndex={-1}
                >
                  {showValue ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              {isEncryptionKey && (
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={handleGenerate}
                  loading={generating}
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Generate
                </Button>
              )}
              <Button
                size="sm"
                onClick={handleSave}
                loading={saving}
                disabled={!value.trim()}
              >
                Save
              </Button>
              {status.set && (
                <Button
                  variant="danger"
                  size="sm"
                  onClick={handleDelete}
                  loading={deleting}
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Remove
                </Button>
              )}
            </div>

            {generatedKey && (
              <div className="rounded-md border border-emerald-200 bg-emerald-50 p-3 space-y-1">
                <p className="text-xs font-medium text-emerald-800">
                  Generated key (copy it somewhere safe):
                </p>
                <code className="block text-xs break-all text-emerald-900 font-mono">
                  {generatedKey}
                </code>
              </div>
            )}

            {error && <p className="text-sm text-red-600">{error}</p>}
            {message && !error && !generatedKey && (
              <p className="text-sm text-emerald-600">{message}</p>
            )}
          </>
        )}
      </div>

      {modalOpen && (
        <SecretInfoModal secretKey={secretKey} onClose={() => setModalOpen(false)} />
      )}
    </>
  );
}

// ── SystemSecretsSection ──────────────────────────────────────────────────────

const SECRET_KEYS: SecretKey[] = [
  "ELEVENLABS_API_KEY",
  "USER_SECRET_ENCRYPTION_KEY",
  "GOOGLE_APPLICATION_CREDENTIALS_JSON",
];

export function SystemSecretsSection() {
  const [statuses, setStatuses] = useState<Statuses | null>(null);
  const [loading, setLoading] = useState(true);

  const loadStatuses = useCallback(async () => {
    const res = await fetch("/api/settings/system-secrets", { cache: "no-store" });
    if (res.ok) {
      setStatuses(await res.json());
    }
  }, []);

  useEffect(() => {
    (async () => {
      setLoading(true);
      await loadStatuses();
      setLoading(false);
    })();
  }, [loadStatuses]);

  return (
    <Card>
      <CardTitle className="mb-1">API Keys &amp; Secrets</CardTitle>
      <CardDescription className="mb-5">
        Server-level credentials used by the application. Values set here are stored
        securely in the database; environment variables always take priority.
      </CardDescription>

      {loading ? (
        <p className="text-sm text-muted">Loading…</p>
      ) : (
        <div className="space-y-6">
          {SECRET_KEYS.map((key, i) => (
            <div key={key}>
              {i > 0 && <div className="border-t border-border mb-6" />}
              <SecretField
                secretKey={key}
                status={
                  statuses?.[key] ?? { set: false, source: "unset" }
                }
                onSaved={loadStatuses}
              />
            </div>
          ))}
        </div>
      )}
    </Card>
  );
}
