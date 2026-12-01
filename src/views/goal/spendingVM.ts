// The Spending tab's view-model: the week, its history, and the charges behind it.
import { catColor } from "../../lib/catColor";
import type { AppData } from "../../types";
import { LEAN_VARIABLE, spendingSlicesBetween } from "../../lib/plan";
import { SPEND_GROUPS, type PlanWeek } from "../../lib/debtPlan";

/** The colour each group wears: the colour of its main category, as Activity shows it. */
const GROUP_CAT: Record<string, string> = { groceries: "groceries", gas: "transport", home: "pets", fun: "dining" };
export const groupColor = (key: string) => catColor(GROUP_CAT[key] ?? "other");

export interface SpendingVM {
  week: PlanWeek;
  history: { from: string; to: string; target: number; spent: number }[];
  charges: { id: string; name: string; date: string; amount: number; group: string; catId: string }[];
}

/** The charges behind the week's groups, biggest first. */
export function weekCharges(data: AppData, week: PlanWeek): SpendingVM["charges"] {
  const lineOf = (cat: string) => LEAN_VARIABLE.find((l) => l.cats.includes(cat))?.key;
  const groupOf = (line?: string) => SPEND_GROUPS.find((g) => line && g.lines.includes(line))?.key;
  const out: SpendingVM["charges"] = [];
  for (const s of spendingSlicesBetween(data.transactions, week.from, week.to)) {
    const g = groupOf(lineOf(s.categoryId));
    if (!g) continue;
    out.push({ id: s.tx.id, name: s.tx.description || s.categoryId, date: s.tx.date, amount: s.amount, group: g, catId: s.categoryId });
  }
  return out.sort((a, b) => b.amount - a.amount || b.date.localeCompare(a.date));
}

