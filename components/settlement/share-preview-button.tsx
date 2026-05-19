"use client";

import { useState } from "react";
import { Link2, Check, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";

export function SharePreviewButton({ showId }: { showId: string }) {
  const [loading, setLoading] = useState(false);
  const [copied, setCopied] = useState(false);
  const [url, setUrl] = useState<string | null>(null);

  const createLink = async () => {
    setLoading(true);
    try {
      const res = await fetch(`/api/shows/${showId}/preview-token`, {
        method: "POST",
      });
      const data = (await res.json()) as { path: string };
      const full =
        typeof window !== "undefined"
          ? `${window.location.origin}${data.path}`
          : data.path;
      setUrl(full);
      await navigator.clipboard.writeText(full);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col items-end gap-2">
      <Button
        type="button"
        variant="secondary"
        size="sm"
        onClick={createLink}
        disabled={loading}
      >
        {loading ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : copied ? (
          <Check className="h-3.5 w-3.5" />
        ) : (
          <Link2 className="h-3.5 w-3.5" />
        )}
        {copied ? "Link copied" : "Share line sheet"}
      </Button>
      {url && (
        <p className="text-[10px] text-ink-400 max-w-[220px] text-right truncate font-mono">
          {url}
        </p>
      )}
      <p className="text-[10px] text-ink-400 max-w-[240px] text-right leading-snug">
        Read-only. Mariana controls who gets the link. Expires in 7 days.
      </p>
    </div>
  );
}
