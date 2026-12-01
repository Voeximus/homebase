// THE PLAN — the whole finance home on one screen (2026-12-01, second pass). The plan is
// one sentence: spend $35 a day, and whatever is not spent goes to the cards. So the
// screen is that sentence, today against it, the week against it, what was spent, and
// one line on the cards. Every figure is read from debtPlan() (src/lib/debtPlan.ts);
// this file only lays it out.
//
// The first version had a Spending tab beside it that stated the same plan three other
// ways ("$250 a week", "$35.71 a day", "of $143", "$36/day left"). It is gone; its
// list of charges lives here now. One number, `week.daily`, is the plan everywhere.
import { ChevronRight, ShieldAlert } from "lucide-react";
import { catColor, catIcon } from "../../lib/catColor";
import { getLang, t } from "../../lib/i18n";
import type { DebtPlanView, PlanMove } from "../../lib/debtPlan";
import { cardName, day, money, money2, range, weekday } from "./fmt";

const TILE = { background: "#141a24", borderColor: "#232d3a" } as const;
const GREEN = "#46d18a";
const RED = "#f0556e";
const AMBER = "#e3b341";
const CYAN = "#34c5e8";

export interface PlanCharge {
  id: string;
  name: string;
  date: string;
  amount: number;
  catId: string;
}

interface Taps {
  onAccounts?: () => void;
  onActivity?: () => void;
  onTxn?: (id: string) => void;
}

/** "$35" when it is whole dollars, "$35.71" when it is not. The plan's number is never rounded away. */
const exact = (n: number) => (Math.abs(n - Math.round(n)) < 0.005 ? money(n) : money2(n));

function dayLetter(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  const i = new Date(y, m - 1, d).getDay();
  return getLang() === "zh" ? "日一二三四五六"[i] : "SMTWTFS"[i];
}

function moveTitle(m: PlanMove): string {
  if (m.kind === "lend") return `${t("Joint")} → ${t("{name}'s checking", { name: t(m.to) })}`;
  const from = t("{name}'s checking", { name: t(m.from) });
  return `${from} → ${m.kind === "joint" ? t("Joint") : cardName(m.to)}`;
}

export function PlanTab({ plan, charges = [], taps = {} }: { plan: DebtPlanView | null; charges?: PlanCharge[]; taps?: Taps }) {
  if (!plan) {
    return (
      <div className="p-6 text-[14px] text-taupe">
        {t("The plan needs both checking accounts connected to work out its moves.")}
      </div>
    );
  }
  const today = plan.today;
  const w = plan.week;
  const daily = w.daily;
  const notStarted = today < w.from;
  const spentToday = w.todaySpent ?? 0;
  const leftToday = daily - spentToday;
  const overToday = leftToday < -0.005;
  const chip =
    notStarted ? null : w.vsPlan > 0.5 ? { text: t("{amount} under so far", { amount: money(w.vsPlan) }), color: GREEN }
    : w.vsPlan < -0.5 ? { text: t("{amount} over so far", { amount: money(-w.vsPlan) }), color: RED }
    : { text: t("On plan"), color: GREEN };
  const next = plan.moves.length ? plan.moves.filter((m) => m.date === plan.moves[0].date) : [];
  const nextIsToday = next.length > 0 && next[0].date <= today;
  // A warning means money would actually run out: an account below $0 even after the
  // plan's moves (Joint lends first when it can). Dipping under the cushion is what the
  // moves are for, so it is not a warning on its own.
  const low = plan.accounts.filter((a) => a.low < -0.5);
  const shown = charges.slice(0, 6);

  return (
    <div className="flex flex-col gap-3 p-4 pb-8">
      {/* ── The plan, in one sentence ── */}
      <div className="px-1">
        <div className="text-[12px] text-taupe">{t("The plan")}</div>
        <div className="text-[26px] font-bold leading-tight text-bone">{t("Spend {amount} a day", { amount: exact(daily) })}</div>
        <div className="text-[12.5px]" style={{ color: "var(--color-faint)" }}>
          {t("Whatever we don't spend goes to the cards.")}
        </div>
      </div>

      {/* ── Today ── */}
      <div className="rounded-[18px] border p-4" style={TILE}>
        <div className="text-[12px] text-taupe">
          {t("Today")} · {weekday(today)}
        </div>
        {notStarted ? (
          <>
            <div className="mt-1 text-[22px] font-bold text-bone">{t("The plan starts {date}", { date: weekday(w.from) })}</div>
            <div className="text-[12.5px] text-taupe">{t("Spending counts from that day on.")}</div>
          </>
        ) : (
          <>
            <div className="mt-1 text-[34px] font-bold leading-tight" style={{ color: overToday ? RED : GREEN }}>
              {overToday ? t("{amount} over", { amount: money2(-leftToday) }) : t("{amount} left", { amount: money2(leftToday) })}
            </div>
            <div className="text-[13px] text-taupe">
              {t("{spent} of {amount} spent today", { spent: money2(spentToday), amount: exact(daily) })}
            </div>
            <div className="mt-3 h-[6px] overflow-hidden rounded-full" style={{ background: "#222b38" }}>
              <div
                className="h-full rounded-full"
                style={{
                  width: `${daily > 0 ? Math.min(100, (Math.max(0, spentToday) / daily) * 100) : 0}%`,
                  background: overToday ? RED : GREEN,
                }}
              />
            </div>
          </>
        )}
      </div>

      {/* ── The week: a day at a time, and what it went on ── */}
      <div className="rounded-[18px] border p-4" style={TILE}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[12px] text-taupe">
            {t("This week")} · {range(w.from, w.to)}
          </span>
          {chip && (
            <span className="rounded-full px-2 py-0.5 text-[11.5px] font-medium" style={{ background: chip.color + "22", color: chip.color }}>
              {chip.text}
            </span>
          )}
        </div>

        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {w.days.map((d) => {
            const isToday = d.date === today;
            const counted = d.spent !== null && d.date <= today;
            const s = d.spent ?? 0;
            const over = counted && s > daily + 0.005;
            const pct = counted && daily > 0 ? Math.min(100, (Math.max(0, s) / daily) * 100) : 0;
            return (
              <div key={d.date} className="flex flex-col items-center gap-1">
                <span className="text-[11px]" style={{ color: isToday ? CYAN : "var(--color-faint)", fontWeight: isToday ? 600 : 400 }}>
                  {dayLetter(d.date)}
                </span>
                <div
                  className="relative h-[56px] w-full max-w-[30px] overflow-hidden rounded-[7px]"
                  style={{
                    background: d.spent === null ? "transparent" : "#222b38",
                    border: d.spent === null ? "1px dashed #232d3a" : isToday ? `1px solid ${CYAN}` : "1px solid transparent",
                  }}
                >
                  <div className="absolute bottom-0 left-0 right-0" style={{ height: `${pct}%`, background: over ? RED : GREEN }} />
                </div>
                <span className="text-[10.5px]" style={{ color: over ? RED : counted ? "var(--color-taupe)" : "var(--color-faint)" }}>
                  {counted ? money(s) : d.spent === null ? "" : "·"}
                </span>
              </div>
            );
          })}
        </div>

        <div className="mt-3 text-[13px] text-taupe">
          {t("{spent} of {target} spent this week", { spent: money(w.spent), target: money(w.target) })}
        </div>

        <div className="mt-3 border-t pt-2" style={{ borderColor: "#232d3a" }}>
          {shown.length === 0 ? (
            <div className="py-1 text-[13px]" style={{ color: "var(--color-faint)" }}>
              {t("Nothing spent yet this week.")}
            </div>
          ) : (
            shown.map((c, i) => {
              const Icon = catIcon(c.catId);
              const col = catColor(c.catId);
              return (
                <button
                  key={`${c.id}-${i}`}
                  onClick={() => taps.onTxn?.(c.id)}
                  className="flex w-full items-center gap-3 py-2 text-left transition active:scale-[0.99]"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px]" style={{ background: col + "26", color: col }}>
                    <Icon size={16} />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13px] font-medium text-bone">{c.name}</span>
                    <span className="block text-[11px]" style={{ color: "var(--color-faint)" }}>
                      {weekday(c.date)}
                    </span>
                  </span>
                  <span className="text-[13px] font-semibold text-bone">{money2(c.amount)}</span>
                </button>
              );
            })
          )}
          {taps.onActivity && (
            <button
              onClick={taps.onActivity}
              className="mt-1 flex w-full items-center justify-end gap-1 py-1 text-[11.5px]"
              style={{ color: "var(--color-faint)" }}
            >
              {charges.length > shown.length ? t("{n} more in Activity", { n: charges.length - shown.length }) : t("All activity")}
              <ChevronRight size={14} />
            </button>
          )}
        </div>
      </div>

      {/* ── The cards ── */}
      <div className="rounded-[18px] border p-4" style={TILE}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[12px] text-taupe">{t("Card debt left")}</span>
          {plan.debtFreeOn && (
            <span className="text-[12px]" style={{ color: GREEN }}>
              {t("$0 by {date}", { date: day(plan.debtFreeOn) + (plan.debtFreeOn.slice(0, 4) !== today.slice(0, 4) ? `, ${plan.debtFreeOn.slice(0, 4)}` : "") })}
            </span>
          )}
        </div>
        <div className="text-[28px] font-bold leading-tight text-bone">{plan.debtLeft > 0.5 ? money(plan.debtLeft) : t("Both cards are paid off")}</div>
        {plan.paidSinceStart > 0.5 && (
          <div className="text-[12px]" style={{ color: GREEN }}>
            {t("{amount} paid since {date}", { amount: money(plan.paidSinceStart), date: day(plan.start) })}
          </div>
        )}
        {next.length > 0 && (
          <div className="mt-3 border-t pt-3" style={{ borderColor: "#232d3a" }}>
            <div className="mb-1.5 text-[12px] text-taupe">
              {nextIsToday ? t("Next move · today") : t("Next move · {date}", { date: weekday(next[0].date) })}
            </div>
            {next.map((m, i) => (
              <div key={i} className="flex items-center justify-between gap-3 py-0.5">
                <span className="min-w-0 truncate text-[13.5px] text-bone">{moveTitle(m)}</span>
                <span className="shrink-0 text-[15px] font-semibold" style={{ color: m.kind === "card" ? GREEN : m.kind === "minimum" ? AMBER : "var(--color-bone)" }}>
                  {money(m.amount)}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Only when something needs a look: an account the plan sees going below $0 ── */}
      {low.length > 0 && (
        <button onClick={taps.onAccounts} className="rounded-[18px] border p-4 text-left transition active:scale-[0.99]" style={{ background: "#1f1a10", borderColor: "#4a3c17" }}>
          <div className="flex items-center gap-1.5 text-[12px]" style={{ color: AMBER }}>
            <ShieldAlert size={14} /> {t("Heads up")}
          </div>
          {low.map((a) => (
            <div key={a.accountId} className="mt-1 text-[13px] text-bone">
              {t("{account} dips to {amount} on {date}", {
                account: a.owner === "Joint" ? t("Joint") : t("{name}'s checking", { name: t(a.owner) }),
                amount: a.low < 0 ? `−${money(-a.low)}` : money(a.low),
                date: day(a.lowOn),
              })}
            </div>
          ))}
        </button>
      )}
    </div>
  );
}
