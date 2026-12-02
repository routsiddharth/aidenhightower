"use client";

import { useState } from "react";
import { uploadImage } from "@/lib/upload";
import { Avatar } from "./avatar";

/** Single image picker that uploads immediately and submits the public URL with the form. */
export function ImageField({ name, initial, label, fallbackName }: { name: string; initial: string | null; label: string; fallbackName: string }) {
  const [url, setUrl] = useState(initial ?? "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="flex items-center gap-4">
      <Avatar name={fallbackName} src={url || null} size={84} />
      <div>
        <span className="eyebrow label">{label}</span>
        <label className="btn btn-outline cursor-pointer !py-2">
          {busy ? "Uploading…" : url ? "Replace photo" : "Upload photo"}
          <input
            type="file"
            accept="image/*"
            className="sr-only"
            disabled={busy}
            onChange={async (e) => {
              const file = e.target.files?.[0];
              if (!file) return;
              setBusy(true);
              setError(null);
              try {
                setUrl((await uploadImage(file, "avatars", 1200)).url);
              } catch (err) {
                setError(err instanceof Error ? err.message : "Upload failed");
              } finally {
                setBusy(false);
              }
            }}
          />
        </label>
        {error && <p className="mt-1 text-sm text-rust">{error}</p>}
      </div>
      <input type="hidden" name={name} value={url} />
    </div>
  );
}
