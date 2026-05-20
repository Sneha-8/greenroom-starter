"use client";

import { useState, useCallback } from "react";
import { AlertCircle, Mail, Copy, Check } from "lucide-react";
import type { DealHealthWarning } from "@/lib/dealHealth";
import {
  buildAgentClarificationEmail,
  type AgentEmailContext,
} from "@/lib/agentClarificationEmail";

type Props = {
  warnings: DealHealthWarning[];
  emailContext: AgentEmailContext;
};

export function DealHealthBanner({ warnings, emailContext }: Props) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyEmail = useCallback(
    async (warning: DealHealthWarning) => {
      const { body } = buildAgentClarificationEmail(warning, emailContext);
      try {
        await navigator.clipboard.writeText(body);
        setCopiedId(warning.id);
        window.setTimeout(() => setCopiedId(null), 2000);
      } catch {
        /* clipboard blocked */
      }
    },
    [emailContext],
  );

  if (warnings.length === 0) return null;

  return (
    <div className="mb-6 space-y-2">
      <div className="eyebrow text-[10px] text-ink-500 mb-1">
        Deal health — fix on Wednesday, not at 2am
      </div>
      {warnings.map((w) => (
        <div
          key={w.id}
          className={`rounded-lg p-4 flex gap-3 ring-1 ring-inset ${
            w.severity === "error"
              ? "bg-rose-50/80 ring-rose-200/70"
              : w.severity === "warn"
                ? "bg-amber-50/60 ring-amber-200/60"
                : "bg-sky-50/50 ring-sky-200/50"
          }`}
        >
          <AlertCircle
            className={`h-4 w-4 mt-0.5 shrink-0 ${
              w.severity === "error"
                ? "text-rose-700"
                : w.severity === "warn"
                  ? "text-amber-700"
                  : "text-sky-700"
            }`}
          />
          <div className="min-w-0 flex-1">
            <div className="text-[13px] font-semibold text-ink-900">{w.title}</div>
            <p className="text-[12px] text-ink-600 mt-0.5 leading-relaxed">
              {w.detail}
            </p>
            {w.action === "email_agent" && (
              <div className="mt-2 flex flex-wrap items-center gap-3">
                <a
                  href={buildAgentClarificationEmail(w, emailContext).mailto}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-brand-700 hover:text-brand-800"
                >
                  <Mail className="h-3 w-3" />
                  Open in email
                </a>
                <button
                  type="button"
                  onClick={() => copyEmail(w)}
                  className="inline-flex items-center gap-1 text-[11.5px] font-medium text-ink-600 hover:text-ink-900"
                >
                  {copiedId === w.id ? (
                    <>
                      <Check className="h-3 w-3 text-brand-700" />
                      Copied draft
                    </>
                  ) : (
                    <>
                      <Copy className="h-3 w-3" />
                      Copy draft
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
