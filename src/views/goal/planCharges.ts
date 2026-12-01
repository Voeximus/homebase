// The charges behind the Plan's week: everything that counted against the daily number,
// newest first, so the list reads like the strip above it — today at the top.
import type { AppData } from "../../types";
import { LEAN_VARIABLE, spendingSlicesBetween } from "../../lib/plan";
import type { PlanWeek } from "../../lib/debtPlan";
import type { PlanCharge } from "./PlanTab";

export function weekCharges(data: AppData, week: PlanWeek): PlanCharge[] {
  const counts = (cat: string) => LEAN_VARIABLE.some((l) => l.cats.includes(cat));
  const out: PlanCharge[] = [];
  for (const s of spendingSlicesBetween(data.transactions, week.from, week.to)) {
    if (!counts(s.categoryId)) continue;
    out.push({ id: s.tx.id, name: s.tx.description || s.categoryId, date: s.tx.date, amount: s.amount, catId: s.categoryId });
  }
  return out.sort((a, b) => b.date.localeCompare(a.date) || b.amount - a.amount);
}
