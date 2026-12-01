// THE PLAN — the finance home screen, built around the household's one goal: both cards
// to $0, safely but quickly. Everything here is read from debtPlan() (src/lib/debtPlan.ts);
// this file only lays it out.
import { ArrowRight, ChevronRight, ShieldCheck, ShieldAlert, CalendarClock } from "lucide-react";
import { t } from "../../lib/i18n";
import type { DebtPlanView, PlanMove } from "../../lib/debtPlan";
import { cardName, day, money, range, weekday } from "./fmt";

const CARD_COLORS = ["#e3b341", "#34c5e8", "#818cf8", "#fb923c"];
const TILE = { background: "#141a24", borderColor: "#232d3a" } as const;

interface Taps {
  onWeek?: () => void;
  onAccounts?: () => void;
  onActivity?: () => void;
}

function dateLong(iso: string, today: string): string {
  return iso.slice(0, 4) === today.slice(0, 4) ? day(iso) : `${day(iso)}, ${iso.slice(0, 4)}`;
}

function moveLine(m: PlanMove): { title: string; sub: string; color: string } {
  const from = t("{name}'s checking", { name: t(m.from) });
  if (m.kind === "joint")
    return { title: `${from} → ${t("Joint")}`, sub: t("Rent and Joint's bills until the next payday"), color: "var(--color-bone)" };
  if (m.kind === "minimum")
    return { title: `${from} → ${cardName(m.to)}`, sub: t("Minimum due. AutoPay covers it if it's on."), color: "#e3b341" };
  return { title: `${from} → ${cardName(m.to)}`, sub: t("Everything above the cushion"), color: "#46d18a" };
}

export function PlanTab({ plan, taps = {} }: { plan: DebtPlanView | null; taps?: Taps }) {
  if (!plan) {
    return (
      <div className="p-6 text-[14px] text-taupe">
        {t("The plan needs both checking accounts connected to work out its moves.")}
      </div>
    );
  }
  const today = plan.today;
  const total = plan.cards.reduce((s, c) => s + Math.max(0, c.balance), 0);
  const next = plan.moves.length ? plan.moves.filter((m) => m.date === plan.moves[0].date) : [];
  const later = plan.moves.slice(next.length, next.length + 6);
  const nextIsToday = next.length > 0 && next[0].date <= today;
  const w = plan.week;
  const paceColor = w.spent > w.target ? "#f0556e" : w.overPace > 0 ? "#e3b341" : "#46d18a";
  const allOk = plan.accounts.every((a) => a.ok);

  return (
    <div className="flex flex-col gap-3 p-4 pb-8">
      {/* ── The goal ── */}
      <div className="px-1">
        <div className="text-[12px] text-taupe">{t("Debt-free plan")}</div>
        <div className="text-[19px] font-semibold text-bone">
          {plan.debtFreeOn
            ? t("Goal: $0 by {date}", { date: dateLong(plan.debtFreeOn, today) })
            : total <= 0.5
              ? t("Both cards are paid off")
              : t("Goal: both cards to $0")}
        </div>
        {plan.debtFreeOnIf && plan.ifCheck && (
          <div className="text-[12px]" style={{ color: "var(--color-faint)" }}>
            {t("{date} if Gino's checks stay about {amount}", {
              date: dateLong(plan.debtFreeOnIf, today),
              amount: money(plan.ifCheck),
            })}
          </div>
        )}
      </div>

      {/* ── Debt left ── */}
      <div className="rounded-[18px] border p-4" style={{ background: "#0e1b1f", borderColor: "#1d3d3e" }}>
        <div className="text-[12px] text-taupe">{t("Card debt left")}</div>
        <div className="flex items-end justify-between gap-2">
          <div className="text-[40px] font-bold leading-tight text-bone">{money(plan.debtLeft)}</div>
          <div className="pb-2 text-right text-[12px]" style={{ color: "#46d18a" }}>
            {t("{amount} paid since {date}", { amount: money(plan.paidSinceStart), date: day(plan.start) })}
          </div>
        </div>
        {total > 0 && (
          <div className="my-3 flex h-2.5 gap-[2px] overflow-hidden rounded-full">
            {plan.cards.map((c, i) =>
              c.balance > 0.5 ? (
                <div
                  key={c.debtId}
                  style={{ flex: c.balance, background: CARD_COLORS[i % CARD_COLORS.length], opacity: i === 0 ? 1 : 0.55 }}
                />
              ) : null,
            )}
          </div>
        )}
        <div className="flex flex-col gap-1.5">
          {plan.cards.map((c, i) => {
            const paying = i === plan.cards.findIndex((x) => x.balance > 0.5);
            return (
              <div key={c.debtId} className="flex items-center justify-between gap-2 text-[13px]">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-[3px]"
                    style={{ background: CARD_COLORS[i % CARD_COLORS.length], opacity: i === 0 ? 1 : 0.55 }}
                  />
                  <span className="truncate text-bone">
                    {c.order} · {cardName(c.label)}
                  </span>
                  <span className="shrink-0 text-[11.5px]" style={{ color: "var(--color-faint)" }}>
                    {c.balance <= 0.5 ? t("paid off") : paying ? t("paying now") : t("next")}
                  </span>
                </span>
                <span className="shrink-0 text-bone">
                  {money(Math.max(0, c.balance))}
                  {c.balance > 0.5 && c.zeroOn && (
                    <span className="text-[11.5px]" style={{ color: "var(--color-faint)" }}>
                      {" "}
                      → $0 {day(c.zeroOn)}
                    </span>
                  )}
                </span>
              </div>
            );
          })}
        </div>
        {plan.plannedCheck != null && (
          <div className="mt-2.5 text-[11px]" style={{ color: "var(--color-faint)" }}>
            {t("Dates use Gino's checks at {amount}. Bigger checks finish sooner.", { amount: money(plan.plannedCheck) })}
          </div>
        )}
      </div>

      {/* ── The next move ── */}
      <div className="rounded-[18px] border p-4" style={TILE}>
        <div className="flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[12px] text-taupe">
            <ArrowRight size={14} style={{ color: "#34c5e8" }} />
            {next.length
              ? nextIsToday
                ? t("Next move · today")
                : t("Next move · {date}", { date: weekday(next[0].date) })
              : t("Next move")}
          </span>
          {next.length > 0 && next[0].kind === "card" && (
            <span className="text-[11px]" style={{ color: "var(--color-faint)" }}>
              {t("{name}'s payday", { name: t(next[0].from) })}
            </span>
          )}
        </div>
        {next.length === 0 ? (
          <div className="mt-2 text-[14px] text-bone">{t("Nothing to send right now.")}</div>
        ) : (
          <div className="mt-2 flex flex-col gap-3">
            {next.map((m, i) => {
              const l = moveLine(m);
              return (
                <div key={i} className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <div className="text-[15px] font-semibold text-bone">{l.title}</div>
                    <div className="text-[12px] text-taupe">{l.sub}</div>
                  </div>
                  <div className="shrink-0 text-[24px] font-bold" style={{ color: l.color }}>
                    {money(m.amount)}
                  </div>
                </div>
              );
            })}
          </div>
        )}
        <div className="mt-3 text-[11px]" style={{ color: "var(--color-faint)" }}>
          {t("The app never moves money. Once a payment shows up at the bank, this updates by itself.")}
        </div>
      </div>

      {/* ── This week ── */}
      <button onClick={taps.onWeek} className="rounded-[18px] border p-4 text-left transition active:scale-[0.99]" style={TILE}>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-[12px] text-taupe">
            {t("This week")} · {range(w.from, w.to)}
          </span>
          <span
            className="rounded-full px-2 py-0.5 text-[11px] font-medium"
            style={{ background: paceColor + "22", color: paceColor }}
          >
            {w.spent > w.target
              ? t("{amount} over", { amount: money(w.spent - w.target) })
              : w.overPace > 0
                ? t("{amount} ahead of pace", { amount: money(w.overPace) })
                : t("On pace")}
          </span>
        </div>
        <div className="mb-3 mt-1 flex items-baseline gap-2">
          <span className="text-[24px] font-bold text-bone">{money(w.spent)}</span>
          <span className="text-[14px]" style={{ color: "var(--color-faint)" }}>
            {t("of {amount}", { amount: money(w.target) })}
            {w.perDay != null && ` · ${t("{amount}/day left", { amount: money(w.perDay) })}`}
          </span>
        </div>
        <div className="flex flex-col gap-2.5">
          {w.groups.map((g) => {
            const pct = g.target > 0 ? Math.min(100, (g.spent / g.target) * 100) : g.spent > 0 ? 100 : 0;
            const c = g.spent > g.target ? "#f0556e" : g.target > 0 && g.spent / g.target > 0.8 ? "#e3b341" : "#46d18a";
            return (
              <div key={g.key}>
                <div className="flex justify-between text-[13px]">
                  <span className="text-bone">{t(g.label)}</span>
                  <span style={{ color: g.spent > g.target ? "#f0556e" : "var(--color-taupe)" }}>
                    {money(g.spent)} / {money(g.target)}
                  </span>
                </div>
                <div className="mt-1 h-[5px] overflow-hidden rounded-full" style={{ background: "#222b38" }}>
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: c }} />
                </div>
              </div>
            );
          })}
        </div>
        <div className="mt-3 flex items-center justify-end gap-1 text-[11.5px]" style={{ color: "var(--color-faint)" }}>
          {t("See spending")} <ChevronRight size={14} />
        </div>
      </button>

      {/* ── Coming up ── */}
      {later.length > 0 && (
        <div className="rounded-[18px] border p-4" style={TILE}>
          <div className="mb-2 flex items-center gap-1.5 text-[12px] text-taupe">
            <CalendarClock size={14} /> {t("Coming up")}
          </div>
          <div className="flex flex-col gap-2">
            {later.map((m, i) => (
              <div key={i} className="flex items-center justify-between gap-2 text-[13px]">
                <span className="min-w-0 truncate">
                  <span style={{ color: "var(--color-faint)" }}>{day(m.date)}</span>
                  <span className="text-bone">
                    {" · "}
                    {t(m.from)} → {m.kind === "joint" ? t("Joint") : cardName(m.to)}
                  </span>
                  {m.kind === "minimum" && (
                    <span style={{ color: "#e3b341" }}>
                      {" · "}
                      {t("minimum")}
                    </span>
                  )}
                </span>
                <span className="shrink-0 font-medium text-bone">{money(m.amount)}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ── Cushions ── */}
      <button onClick={taps.onAccounts} className="rounded-[18px] border p-4 text-left transition active:scale-[0.99]" style={TILE}>
        <div className="mb-2 flex items-center justify-between">
          <span className="flex items-center gap-1.5 text-[12px] text-taupe">
            {allOk ? <ShieldCheck size={14} style={{ color: "#46d18a" }} /> : <ShieldAlert size={14} style={{ color: "#e3b341" }} />}
            {allOk ? t("Every account keeps its cushion") : t("Cushion check")}
          </span>
          <span className="text-[11px]" style={{ color: "var(--color-faint)" }}>
            {t("{amount} each", { amount: money(plan.cushion) })}
          </span>
        </div>
        <div className="flex flex-col gap-1.5">
          {plan.accounts.map((a) => (
            <div key={a.accountId} className="flex items-center justify-between gap-2 text-[13px]">
              <span className="flex items-center gap-2">
                <span className="h-2 w-2 rounded-full" style={{ background: a.ok ? "#46d18a" : "#e3b341" }} />
                <span className="text-bone">{t(a.owner)}</span>
              </span>
              <span className="text-right">
                <span className="text-bone">{money(a.balance)}</span>
                {!a.ok && (
                  <span className="text-[11.5px]" style={{ color: "#e3b341" }}>
                    {" · "}
                    {t("low {amount} on {date}", { amount: money(a.low), date: day(a.lowOn) })}
                  </span>
                )}
              </span>
            </div>
          ))}
        </div>
      </button>
    </div>
  );
}
