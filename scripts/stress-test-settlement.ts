/**
 * Settlement E2E stress test — run: npx tsx scripts/stress-test-settlement.ts
 */
import { db } from "../db";
import { deals, shows, ticketSales, expenses } from "../db/schema";
import { eq } from "drizzle-orm";
import { calculateSettlement } from "../lib/dealMath";
import { parseDealFromText } from "../lib/parseDeal";
import { getDealHealthWarnings } from "../lib/dealHealth";

const HERO_IDS = [
  "show_0368",
  "show_0023",
  "show_0014",
  "show_coastal_spell_dispute",
];

async function loadShow(showId: string) {
  const showRows = await db.select().from(shows).where(eq(shows.id, showId));
  if (!showRows[0]) return null;
  const dealRows = await db.select().from(deals).where(eq(deals.showId, showId));
  const tickets = await db
    .select()
    .from(ticketSales)
    .where(eq(ticketSales.showId, showId));
  const exps = await db.select().from(expenses).where(eq(expenses.showId, showId));
  return { show: showRows[0], deal: dealRows[0], tickets, exps };
}

async function main() {
  const allDeals = await db.select().from(deals);
  const byType: Record<string, number> = {};
  const supported: string[] = [];
  const unsupported: string[] = [];

  console.log("=== DEAL TYPE COVERAGE ===\n");
  for (const d of allDeals) {
    byType[d.dealType] = (byType[d.dealType] ?? 0) + 1;
  }
  console.log(byType);

  console.log("\n=== PER-SHOW CALCULATION ===\n");
  for (const d of allDeals) {
    const data = await loadShow(d.showId);
    if (!data?.deal) continue;
    const calc = calculateSettlement({
      deal: data.deal,
      ticketSales: data.tickets,
      expenses: data.exps,
    });
    const gross = data.tickets.reduce((s, t) => s + t.gross, 0);
    const line = `${d.showId} | ${d.dealType} | gross $${gross.toFixed(0)} | ${
      calc.supported
        ? `OK → $${calc.totalToArtist.toFixed(2)}`
        : `BLOCKED: ${calc.reason.slice(0, 60)}`
    }`;
    if (calc.supported) supported.push(d.showId);
    else unsupported.push(d.showId);
    if (
      HERO_IDS.includes(d.showId) ||
      d.dealType === "vs" ||
      d.dealType === "percentage_of_net"
    ) {
      console.log(line);
      if (calc.supported && calc.vsComparison) {
        console.log(
          `   vs A=$${calc.vsComparison.optionA} B=$${calc.vsComparison.optionB.toFixed(2)} winner=${calc.vsComparison.winner} basis=${calc.vsComparison.percentageBasis}`,
        );
      }
    }
  }

  console.log(`\nSupported: ${supported.length} / ${allDeals.length}`);
  console.log(`Unsupported: ${unsupported.length}`);

  console.log("\n=== HERO SHOW DETAIL (show_0368) ===\n");
  const hero = await loadShow("show_0368");
  if (hero?.deal) {
    const calc = calculateSettlement({
      deal: hero.deal,
      ticketSales: hero.tickets,
      expenses: hero.exps,
    });
    if (calc.supported) {
      const fees = hero.tickets.reduce((s, t) => s + t.fees, 0);
      const exp = hero.exps
        .filter((e) => !e.absorbedByVenue)
        .reduce((s, e) => s + e.amount, 0);
      const gross = hero.tickets.reduce((s, t) => s + t.gross, 0);
      const pct = hero.deal.percentage ?? 0;
      const manualB = gross * pct;
      console.log("DB deal:", {
        type: hero.deal.dealType,
        guarantee: hero.deal.guaranteeAmount,
        pct: hero.deal.percentage,
        basis: hero.deal.percentageBasis,
      });
      console.log("Inputs:", { gross, fees, expensesPassed: exp });
      console.log("Manual 85% of gross:", manualB.toFixed(2));
      console.log("Engine total:", calc.totalToArtist.toFixed(2));
      console.log("Formula:", calc.finalFormula);
    }
  }

  console.log("\n=== PARSER SCENARIOS ===\n");
  const scenarios = [
    {
      name: "clean_vs",
      text: "$6,583 vs 85% of GROSS (no expense deductions), whichever greater. Hospitality cap $500.",
    },
    {
      name: "net_vs",
      text: "$5,000 guarantee vs 80% of net after expenses, whichever greater. Expenses capped at $3,950. Hospitality $400.",
    },
    {
      name: "ambiguous",
      text: "Artist receives 85% of gross or net after expenses, whichever calculation is greater per standard practice. Marketing recoup applies.",
    },
    {
      name: "sparse",
      text: "Back-end deal. Talk to agent. Standard room deal.",
    },
  ];
  for (const s of scenarios) {
    const p = parseDealFromText(s.text);
    console.log(
      `${s.name}: type=${p.dealType} g=${p.guaranteeAmount} pct=${p.percentage} basis=${p.percentageBasis} warnings=${p.warnings.length}`,
    );
  }

  console.log("\n=== show_0023 (net vs in DB) ===\n");
  const s23 = await loadShow("show_0023");
  if (s23?.deal) {
    console.log("Deal:", {
      type: s23.deal.dealType,
      guarantee: s23.deal.guaranteeAmount,
      pct: s23.deal.percentage,
      basis: s23.deal.percentageBasis,
      notes: s23.deal.dealNotesFreetext?.slice(0, 80),
    });
    const calc = calculateSettlement({
      deal: s23.deal,
      ticketSales: s23.tickets,
      expenses: s23.exps,
    });
    console.log(
      calc.supported ? `OK $${calc.totalToArtist}` : `BLOCKED: ${calc.reason}`,
    );
    if (calc.supported && calc.vsComparison) {
      console.log("vs:", calc.vsComparison);
    }
    const health = getDealHealthWarnings({ deal: s23.deal, expenses: s23.exps });
    console.log("Health warnings:", health.length);
  }

  process.exit(0);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
