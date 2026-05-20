import type { DealHealthWarning } from "@/lib/dealHealth";

export type AgentEmailContext = {
  agentEmail?: string | null;
  agentName?: string | null;
  artistName: string;
  showDateLabel: string;
  dealNotesFreetext?: string | null;
};

export function buildAgentClarificationEmail(
  warning: DealHealthWarning,
  ctx: AgentEmailContext,
): { subject: string; body: string; mailto: string } {
  const agentGreeting = ctx.agentName?.trim()
    ? `Hi ${ctx.agentName.split(" ")[0]},`
    : "Hi,";

  const notesBlock = ctx.dealNotesFreetext?.trim()
    ? `\n\nDeal language we're working from:\n"${ctx.dealNotesFreetext.trim().slice(0, 600)}${ctx.dealNotesFreetext.length > 600 ? "…" : ""}"\n`
    : "";

  const subject = `Clarification — ${ctx.artistName} @ The Crescent (${ctx.showDateLabel})`;

  const body = `${agentGreeting}

Quick clarification on ${ctx.artistName} (${ctx.showDateLabel}) before we settle:

${warning.title}
${warning.detail}

Could you confirm the intended reading in writing so we're aligned before show night?

Thanks,
Mariana Reyes
Lead Booker, The Crescent
${notesBlock}`;

  const to = ctx.agentEmail?.trim() ?? "";
  const mailto = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

  return { subject, body, mailto };
}
