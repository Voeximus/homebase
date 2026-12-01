// SPENDING — the week against the plan's weekly target, in the four groups the household
// agreed, the charges that made it, and how the last weeks went. Every figure comes from
// planWeek() / weekHistory() in src/lib/debtPlan.ts, the same numbers the Plan tab shows.
import { ChevronRight } from "lucide-react";
import { catColor, catIcon, conicFromSegments } from "../../lib/catColor";
import { t } from "../../lib/i18n";
import { SPEND_GROUPS } from "../../lib/debtPlan";
import { groupColor, type SpendingVM } from "./spendingVM";
import { day, money, money2, range } from "./fmt";

const TILE = { background: "#141a24", borderColor: "#232d3a" } as const;

export function SpendingTab({ vm, onTxn }: { vm: SpendingVM; onTxn?: (id: string) => void }) {
  const w = vm.week;
  const segs = w.groups.map((g) => ({ color: groupColor(g.key), value: g.spent }));
  const anySpent = w.spent > 0;
  const over = w.spent > w.target;
  const weekDays = Math.round((Date.parse(w.to) - Date.parse(w.from)) / 86400000) + 1;
  const daily = weekDays > 0 ? w.target / weekDays : 0;
  const maxHist = Math.max(1, ...vm.history.map((h) => Math.max(h.spent, h.target)), w.spent, w.target);

  return (
    <div className="flex flex-col gap-3 p-4 pb-8">
      <div className="px-1">
        <div className="text-[12px] text-taupe">{t("Spending")}</div>
        <div className="text-[19px] font-semibold text-bone">
          {t("{amount} a week · {daily} a day", { amount: money((w.target / Math.max(1, weekDays)) * 7), daily: money2(daily) })}
        </div>
        <div className="text-[12px]" style={{ color: "var(--color-faint)" }}>
          {t("Every dollar under this goes to the cards.")}
        </div>
      </div>

      {/* ── The week ── */}
      <div className="rounded-[18px] border p-4" style={TILE}>
        <div className="text-[12px] text-taupe">
          {t("This week")} · {range(w.from, w.to)}
          {w.partial && ` · ${t("plan started {date}", { date: day(w.from) })}`}
        </div>
        <div className="mt-3 flex items-center gap-5">
          <div className="relative h-[124px] w-[124px] shrink-0">
            <div
              className="h-full w-full rounded-full"
              style={{ background: anySpent ? conicFromSegments(segs, 0) : "#222b38" }}
            />
            <div className="absolute inset-[16px] flex flex-col items-center justify-center rounded-full" style={{ background: "#141a24" }}>
              <span className="text-[20px] font-bold" style={{ color: over ? "#f0556e" : "var(--color-bone)" }}>
                {money(w.spent)}
              </span>
              <span className="text-[11px] text-taupe">{t("of {amount}", { amount: money(w.target) })}</span>
            </div>
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2">
            <div className="text-[13px]" style={{ color: over ? "#f0556e" : w.overPace > 0 ? "#e3b341" : "#46d18a" }}>
              {over
                ? t("{amount} over this week", { amount: money(w.spent - w.target) })
                : w.overPace > 0
                  ? t("{amount} ahead of pace", { amount: money(w.overPace) })
                  : t("On pace")}
            </div>
            <div className="text-[12px] text-taupe">
              {t("By today: {amount}", { amount: money(w.paceTarget) })}
            </div>
            {w.perDay != null && (
              <div className="text-[12px] text-taupe">
                {t("{amount} a day for the {n} days left", { amount: money(w.perDay), n: w.daysLeft })}
              </div>
            )}
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3">
          {w.groups.map((g) => {
            const pct = g.target > 0 ? Math.min(100, (g.spent / g.target) * 100) : g.spent > 0 ? 100 : 0;
            const c = groupColor(g.key);
            const gOver = g.spent > g.target;
            return (
              <div key={g.key}>
                <div className="flex items-baseline justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: c }} />
                    <span className="truncate text-[14px] text-bone">{t(g.label)}</span>
                  </span>
                  <span className="shrink-0 text-[13px]" style={{ color: gOver ? "#f0556e" : "var(--color-bone)" }}>
                    {money(g.spent)} <span style={{ color: "var(--color-faint)" }}>/ {money(g.target)}</span>
                  </span>
                </div>
                <div className="ml-[18px] text-[11px]" style={{ color: "var(--color-faint)" }}>
                  {t(g.note)}
                  {g.target > 0 && ` · ${t("{amount} a day", { amount: money2(g.target / Math.max(1, weekDays)) })}`}
                </div>
                <div className="ml-[18px] mt-1 h-[5px] overflow-hidden rounded-full" style={{ background: "#222b38" }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: gOver ? "#f0556e" : c }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* ── Where it went ── */}
      <div className="rounded-[18px] border p-4" style={TILE}>
        <div className="mb-2 text-[12px] text-taupe">{t("Where it went this week")}</div>
        {vm.charges.length === 0 ? (
          <div className="text-[13px] text-bone">{t("Nothing spent yet this week.")}</div>
        ) : (
          <div className="flex flex-col">
            {vm.charges.slice(0, 8).map((c, i) => {
              const Icon = catIcon(c.catId);
              const col = catColor(c.catId);
              return (
                <button
                  key={`${c.id}-${i}`}
                  onClick={() => onTxn?.(c.id)}
                  className="flex items-center gap-3 py-2 text-left transition active:scale-[0.99]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]" style={{ background: col + "26", color: col }}>
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-bone">{c.name}</span>
                    <span className="block text-[11px]" style={{ color: "var(--color-faint)" }}>
                      {day(c.date)} · {t(SPEND_GROUPS.find((g) => g.key === c.group)?.label ?? "")}
                    </span>
                  </span>
                  <span className="text-[13px] font-semibold text-bone">{money2(c.amount)}</span>
                  <ChevronRight size={14} style={{ color: "var(--color-faint)" }} />
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* ── The last weeks ── */}
      <div className="rounded-[18px] border p-4" style={TILE}>
        <div className="mb-3 text-[12px] text-taupe">{t("Week by week")}</div>
        <div className="flex flex-col gap-2.5">
          {[...vm.history, { from: w.from, to: w.to, target: w.target, spent: w.spent }].map((h) => {
            const hOver = h.spent > h.target;
            return (
              <div key={h.from}>
                <div className="flex justify-between text-[12.5px]">
                  <span className="text-taupe">{range(h.from, h.to)}</span>
                  <span style={{ color: hOver ? "#f0556e" : "#46d18a" }}>
                    {money(h.spent)} <span style={{ color: "var(--color-faint)" }}>/ {money(h.target)}</span>
                  </span>
                </div>
                <div className="relative mt-1 h-[6px] overflow-hidden rounded-full" style={{ background: "#222b38" }}>
                  <div
                    className="h-full rounded-full"
                    style={{ width: `${Math.min(100, (h.spent / maxHist) * 100)}%`, background: hOver ? "#f0556e" : "#46d18a" }}
                  />
                  <div className="absolute top-0 h-full w-[2px]" style={{ left: `${(h.target / maxHist) * 100}%`, background: "#eef2f7" }} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-2 text-[11px]" style={{ color: "var(--color-faint)" }}>
          {t("The white tick is the week's target.")}
        </div>
      </div>
    </div>
  );
}
