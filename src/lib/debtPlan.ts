// THE DEBT-FREE PLAN — the goal the finance tabs are built around (set 2026-12-01;
// counted from 2026-12-02, the first day after the household's last spree).
//
// The household's decision, in their words: handle the credit card debt "safely but
// quickly". It is NOT a plan built around dodging interest; a month or two of interest
// is an accepted cost. The rules:
//
//   1. Stop adding to the cards. Everyday spending comes out of checking.
//   2. Keep a cushion in each personal checking account, and keep Joint funded for
//      the bills it pays.
//   3. Every payday, everything above the cushion goes to the cards — one card at a
//      time, in CARD_ORDER.
//
// This module turns the live ledger into that plan: the card debt left, each card's
// order and projected $0 date, the next money move, the moves coming up, and whether
// every account keeps its cushion. It never moves money; it says what to send where.
//
// Pure: the same data and the same `now` give the same answer, so the Plan tab, the
// Spending tab and any assistant reading it can never disagree.
//
// The repo is public. Nothing here is a household figure: the cushion and the shares
// are the plan's own settings, and every balance, bill and paycheck is read from data.

import type { Account, AccountOwner, AppData, Debt, Transaction } from "../types";
import { addDaysISO, isoDate } from "./format";
import { dueOn, monthCalendar, monthlySchedule } from "./schedule";
import { isCreditAccount } from "./recurring";
import { isOpenDebt, LEAN_VARIABLE, lineSpent, spentByCategoryBetween } from "./plan";
import { billEvidence } from "./headline";
import { moneyBackOf, planForWeek, weekOf } from "./weekPlan";
import { transferIds } from "./flow";

// ── the plan's settings ───────────────────────────────────────────────────────

export const DEBT_PLAN = {
  /** The day the household started the plan. Progress is counted from here. */
  start: "2026-12-02",
  /** Kept in each personal checking account at all times. */
  cushion: 300,
  /** Joint's bills are funded on the month-end payday, split between the two. */
  jointShareGino: 0.55,
  /** Joint keeps this much on top of its bills. */
  jointBuffer: 10,
  /**
   * Joint lends to a checking account that would dip below its cushion before the
   * month-end top-up — but only from what it holds above its own bills and this much.
   * The top-up is worked out from Joint's balance, so it pays the loan back by itself.
   */
  jointLendFloor: 100,
  /** Who pays everyday spending out of checking (the rest is Xinyan's). */
  spendShareGino: 0.56,
  /** How far ahead a payday's payment looks to be sure the cushion holds. */
  lookAheadDays: 45,
  /** How far the projection runs before it stops looking for a $0 date. */
  horizonDays: 330,
  /** A payment smaller than this is not worth a move. */
  minMove: 25,
  /** Payments are rounded down to this many dollars. */
  roundTo: 10,
} as const;

/**
 * The cards, in the order they are paid off. Matched by the last four digits in the
 * debt's name (the debts table names them that way, and ATTACK_ORDER already does).
 * Xinyan's card first: it is nearly at its limit and charges the higher rate.
 * `statementDay` / `dueDay` are days of the month, for the minimum-payment safety net.
 */
export const CARD_ORDER: readonly { last4: string; statementDay: number; dueDay: number }[] = [
  { last4: "6813", statementDay: 12, dueDay: 9 },
  { last4: "4728", statementDay: 22, dueDay: 19 },
];

/** The weekly spending target, shown as four groups of the budget's lines. */
export const SPEND_GROUPS: readonly { key: string; label: string; note: string; lines: readonly string[] }[] = [
  { key: "groceries", label: "Groceries", note: "Cook at home", lines: ["groceries"] },
  { key: "gas", label: "Gas", note: "Fill-ups", lines: ["gas"] },
  { key: "home", label: "Puppy and household", note: "Puppy, home, shopping", lines: ["pets", "household"] },
  { key: "fun", label: "Eating out and fun", note: "Restaurants, coffee, other", lines: ["dining", "misc"] },
];

// ── output shapes ─────────────────────────────────────────────────────────────

export type Person = "Gino" | "Xinyan";

export interface PlanCard {
  debtId: string;
  /** "Xinyan's card" / "Gino's card". */
  label: string;
  owner: AccountOwner;
  accountId: string | null;
  /** What is owed now, including charges still processing. */
  balance: number;
  pending: number;
  apr: number;
  /** 1-based position in the payoff order. */
  order: number;
  /** Projected date it reaches $0 with checks at their planned amount, or null. */
  zeroOn: string | null;
  /** The same, if Gino's checks stay at their recent size. Null when no different. */
  zeroOnIf: string | null;
}

/** "lend" is Joint → a person's checking, so it does not dip before payday. */
export type MoveKind = "card" | "joint" | "minimum" | "lend";

export interface PlanMove {
  date: string;
  kind: MoveKind;
  /** Whose checking the money leaves; "Joint" only on a "lend". */
  from: Person | "Joint";
  /** Where the money goes: a card's label, "Joint", or on a "lend" the person. */
  to: string;
  debtId?: string;
  amount: number;
  /** The date is before today: the move is still waiting to be made. */
  overdue: boolean;
}

export interface CushionLine {
  owner: AccountOwner;
  accountId: string;
  balance: number;
  /** The lowest the account goes in the next 30 days, with the plan's moves made. */
  low: number;
  lowOn: string;
  /** The floor this account is held to: the cushion, or $0 for Joint. */
  floor: number;
  ok: boolean;
}

export interface PlanGroup {
  key: string;
  label: string;
  note: string;
  target: number;
  spent: number;
}

/** One day of the week on the Plan's strip. */
export interface PlanDay {
  date: string;
  /** What the day spent, net of money back. Null before the plan started. */
  spent: number | null;
}

export interface PlanWeek {
  from: string;
  to: string;
  /** True when the plan started inside this week, so the week is counted from then. */
  partial: boolean;
  /**
   * THE PLAN'S ONE NUMBER: what the household spends a day — the week's plan over 7.
   * Every screen that states the plan states this figure, so they cannot disagree.
   */
  daily: number;
  /** Sunday to Saturday. The days add up to `spent` exactly, money back included. */
  days: PlanDay[];
  /** Today's spending, or null when today is not inside the counted week. */
  todaySpent: number | null;
  /** paceTarget − spent: above 0 is under the plan so far this week, below 0 over it. */
  vsPlan: number;
  target: number;
  spent: number;
  left: number;
  /** What the week should have spent by the end of today, at an even pace. */
  paceTarget: number;
  /** spent − paceTarget when ahead of pace, else 0. */
  overPace: number;
  daysLeft: number;
  /** max(0, left) over the days left, or null when the week is over. */
  perDay: number | null;
  groups: PlanGroup[];
}

export interface DebtPlanView {
  today: string;
  start: string;
  cushion: number;
  /** All card debt now, including charges still processing. */
  debtLeft: number;
  /** Paid to the cards since the plan started. */
  paidSinceStart: number;
  /** Charged to the cards since the plan started (interest included). */
  chargedSinceStart: number;
  /** What the cards owed on the start day, worked back from today. */
  startDebt: number;
  cards: PlanCard[];
  /** Moves from today on, soonest first. */
  moves: PlanMove[];
  nextMove: PlanMove | null;
  debtFreeOn: string | null;
  debtFreeOnIf: string | null;
  /** The planned paycheck the projection uses for Gino, and his recent real one. */
  plannedCheck: number | null;
  ifCheck: number | null;
  accounts: CushionLine[];
  week: PlanWeek;
}

// ── small date helpers (calendar dates, no clock) ─────────────────────────────

const pad2 = (n: number) => String(n).padStart(2, "0");
const ymd = (monthKey: string, day: number) => `${monthKey}-${pad2(day)}`;
const monthKeyOfISO = (iso: string) => iso.slice(0, 7);
function daysInMonthKey(monthKey: string): number {
  const [y, m] = monthKey.split("-").map(Number);
  return new Date(y, m, 0).getDate();
}
function shiftMonth(monthKey: string, n: number): string {
  const [y, m] = monthKey.split("-").map(Number);
  const d = new Date(y, m - 1 + n, 1);
  return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}`;
}
export function daysBetween(a: string, b: string): number {
  const [y1, m1, d1] = a.split("-").map(Number);
  const [y2, m2, d2] = b.split("-").map(Number);
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}
const dayOf = (iso: string) => Number(iso.slice(8, 10));
/** A day of the month in a given month, clamped to the month's length. */
const dateInMonth = (monthKey: string, day: number) => ymd(monthKey, Math.min(day, daysInMonthKey(monthKey)));

// ── reading the ledger ────────────────────────────────────────────────────────

const PERSONS: Person[] = ["Gino", "Xinyan"];

/** The checking account a person spends from: their own, lowest sort order first. */
export function checkingOf(accounts: readonly Account[], owner: AccountOwner): Account | undefined {
  return accounts
    .filter((a) => a.owner === owner && !isCreditAccount(a))
    .sort((a, b) => a.sortOrder - b.sortOrder)[0];
}

const last4In = (name: string) => name.match(/(\d{4})\D*$/)?.[1] ?? null;

/** The open debts that are credit cards, each with the card account it lives on. */
export function planCards(data: Pick<AppData, "debts" | "accounts">): { debt: Debt; account: Account | null; rank: number; cfg: (typeof CARD_ORDER)[number] | null }[] {
  const credit = data.accounts.filter(isCreditAccount);
  const out: { debt: Debt; account: Account | null; rank: number; cfg: (typeof CARD_ORDER)[number] | null }[] = [];
  for (const d of data.debts) {
    if (!isOpenDebt(d)) continue;
    const l4 = last4In(d.name);
    const cfgIdx = l4 ? CARD_ORDER.findIndex((c) => c.last4 === l4) : -1;
    // The card account: the one the debt is hard-linked to, else (for an older row
    // with no link) a credit account carrying the same balance — the bank trigger
    // keeps the two equal, so an exact match is the same card.
    const account =
      (d.providerAccountId ? credit.find((a) => a.providerAccountId === d.providerAccountId) : undefined) ??
      (l4 ? credit.find((a) => a.last4 === l4) : undefined) ??
      credit.find((a) => Math.abs(a.balance - d.balance) < 0.005) ??
      null;
    if (!account && cfgIdx === -1) continue; // not a card
    out.push({ debt: d, account, rank: cfgIdx === -1 ? 100 : cfgIdx, cfg: cfgIdx === -1 ? null : CARD_ORDER[cfgIdx] });
  }
  out.sort((a, b) => a.rank - b.rank || a.debt.balance - b.debt.balance);
  return out;
}

/** A card payment out of a checking account, and which card it paid (by last four). */
export function cardPaymentLast4(tx: Transaction): string | null {
  if (tx.type !== "expense") return null;
  const text = `${tx.description ?? ""} ${tx.rawDescription ?? ""}`;
  const m = text.match(/\bCRD\s*(\d{4})\b/i);
  if (m) return m[1];
  return null;
}

/** Signed processing charges on a card: purchases add, credits subtract. */
function pendingOn(txns: readonly Transaction[], accountId: string): number {
  let s = 0;
  for (const t of txns) {
    if (!t.pending || t.accountId !== accountId) continue;
    s += t.type === "expense" ? t.amount : -t.amount;
  }
  return s;
}

// ── the simulation ────────────────────────────────────────────────────────────

interface SimCard {
  debtId: string;
  label: string;
  payer: string; // the checking account that pays its minimum
  last4: string | null;
  balance: number;
  rate: number; // daily
  statementDay: number;
  dueDay: number;
  accrued: number;
  paidSince: number;
  minDue: number;
  zeroOn: string | null;
}
interface SimState {
  bal: Record<string, number>;
  cards: SimCard[];
}
interface Day {
  bills: { acct: string; amount: number; card?: string }[];
  pays: { acct: string; person: Person; amount: number; landed: boolean }[];
  spend: Record<string, number>;
  fund: boolean;
}

const cloneState = (s: SimState): SimState => ({
  bal: { ...s.bal },
  cards: s.cards.map((c) => ({ ...c })),
});

interface Ctx {
  today: string;
  days: Map<string, Day>;
  G: string;
  X: string;
  J: string | null;
  fundNeed: Map<string, number>; // funding date → Joint bills until the next funding
  cushion: number;
}

/** One day without the discretionary payment, in the order money really moves:
 *  pay lands, Joint is topped up, bills go out, interest posts, minimums, spending. */
function stepDay(ctx: Ctx, s: SimState, d: string, moves: PlanMove[] | null): void {
  const day = ctx.days.get(d);
  if (day) for (const p of day.pays) if (!p.landed) s.bal[p.acct] = (s.bal[p.acct] ?? 0) + p.amount;
  // Joint: on the funding day, top it up for its bills until the next funding day
  // (that day's own bills included, the next funding day's not).
  if (ctx.J && day?.fund) {
    const need = Math.ceil((ctx.fundNeed.get(d) ?? 0) + DEBT_PLAN.jointBuffer - (s.bal[ctx.J] ?? 0));
    if (need > 0) {
      // A small top-up is one transfer, not two: below twice the smallest move, Gino
      // sends all of it.
      const g = need < DEBT_PLAN.minMove * 2 ? need : Math.ceil(need * DEBT_PLAN.jointShareGino);
      const x = need - g;
      s.bal[ctx.G] -= g;
      s.bal[ctx.X] -= x;
      s.bal[ctx.J] += need;
      if (moves) {
        if (g > 0) moves.push({ date: d, kind: "joint", from: "Gino", to: "Joint", amount: g, overdue: false });
        if (x > 0) moves.push({ date: d, kind: "joint", from: "Xinyan", to: "Joint", amount: x, overdue: false });
      }
    }
  }
  if (day) {
    for (const b of day.bills) {
      if (b.card) {
        const c = s.cards.find((x) => x.debtId === b.card);
        if (c) c.balance += b.amount;
      } else s.bal[b.acct] = (s.bal[b.acct] ?? 0) - b.amount;
    }
  }
  // Interest accrues daily and posts on the statement day.
  const dom = dayOf(d);
  const mk = monthKeyOfISO(d);
  for (const c of s.cards) {
    if (c.balance > 0) c.accrued += c.balance * c.rate;
    if (dom === Math.min(c.statementDay, daysInMonthKey(mk))) {
      c.balance += c.accrued;
      c.minDue = c.balance > 0.5 ? Math.min(c.balance, Math.max(25, Math.floor(c.balance * 0.01 + c.accrued))) : 0;
      c.accrued = 0;
      c.paidSince = 0;
    }
  }
  // The minimum, two days before a card's due date, if nothing has paid it this cycle.
  for (const c of s.cards) {
    if (c.balance <= 0.5 || c.minDue <= 0) continue;
    const due = dateInMonth(mk, c.dueDay);
    if (d !== addDaysISO(due, -2)) continue;
    const short = c.minDue - c.paidSince;
    if (short <= 0.5) continue;
    const amt = Math.min(c.balance, Math.ceil(short));
    s.bal[c.payer] -= amt;
    c.balance -= amt;
    c.paidSince += amt;
    if (moves) moves.push({ date: d, kind: "minimum", from: c.payer === ctx.G ? "Gino" : "Xinyan", to: c.label, debtId: c.debtId, amount: amt, overdue: false });
  }
  if (day) for (const [acct, amt] of Object.entries(day.spend)) s.bal[acct] = (s.bal[acct] ?? 0) - amt;
}

/** Pay `amount` to the cards in order. */
function payCards(s: SimState, from: string, amount: number, d: string, person: Person, moves: PlanMove[] | null): void {
  let left = amount;
  s.bal[from] -= amount;
  for (const c of s.cards) {
    if (left <= 0.005) break;
    const owed = c.balance + c.accrued;
    if (owed <= 0.5) continue;
    const pay = Math.min(left, owed);
    c.balance -= pay;
    c.paidSince += pay;
    left -= pay;
    if (c.balance <= 0.5 && !c.zeroOn) c.zeroOn = d;
    if (moves) moves.push({ date: d, kind: "card", from: person, to: c.label, debtId: c.debtId, amount: Math.round(pay * 100) / 100, overdue: false });
  }
  // Anything left over (every card at $0) stays in checking.
  if (left > 0.005) s.bal[from] += left;
}

/** The lowest each account reaches over the next `days`, with no further card payments. */
function lookAheadLows(ctx: Ctx, s0: SimState, from: string, days: number): Record<string, number> {
  const s = cloneState(s0);
  const low: Record<string, number> = { ...s.bal };
  for (let i = 1; i <= days; i++) {
    const d = addDaysISO(from, i);
    stepDay(ctx, s, d, null);
    for (const k of Object.keys(s.bal)) if (s.bal[k] < low[k]) low[k] = s.bal[k];
  }
  return low;
}

/**
 * Joint → checking, at the start of day `d`, when a personal account would dip below its
 * cushion before Joint's next top-up. Joint lends only what stays above its own bills
 * and `jointLendFloor` until then. First enough to keep every account above $0, then
 * toward the cushion, each in proportion to its need; whole $10s, never more than the
 * room. The window ends the day before the top-up because the top-up refills Joint
 * from its balance — the loan comes back there, and lending against the top-up's own
 * transfers would only send the money round in a circle.
 */
function lendFromJoint(ctx: Ctx, s: SimState, d: string, moves: PlanMove[] | null): void {
  if (!ctx.J) return;
  const nextFund = [...ctx.fundNeed.keys()].filter((f) => f >= d).sort()[0] ?? addDaysISO(d, 31);
  const span = Math.min(daysBetween(d, nextFund), DEBT_PLAN.lookAheadDays);
  if (span <= 0) return;
  const low = lookAheadLows(ctx, s, addDaysISO(d, -1), span);
  const room = (low[ctx.J] ?? 0) - DEBT_PLAN.jointLendFloor;
  if (room < DEBT_PLAN.roundTo) return;
  const accts = [ctx.X, ctx.G];
  const toZero = accts.map((a) => Math.max(0, -(low[a] ?? 0)));
  const toCushion = accts.map((a) => Math.max(0, ctx.cushion - (low[a] ?? 0)));
  if (toCushion.every((n) => n < 1)) return;
  const sum = (xs: number[]) => xs.reduce((t, x) => t + x, 0);
  const step = DEBT_PLAN.roundTo;
  const up = (n: number) => Math.ceil(n / step - 1e-9) * step;
  const down = (n: number) => Math.floor(n / step + 1e-9) * step;
  // 1. Above $0 first, rounded UP so the dip is fully covered — or, when the room cannot
  //    cover both, shared in proportion and rounded down to fit.
  const z = sum(toZero);
  let zero = toZero.map(up);
  if (sum(zero) > room) {
    zero = toZero.map((n) => down((n * room) / z));
    // Every whole $10 of the room goes out now, to the biggest dips first, so none is
    // left over to make a second small transfer a few days later.
    for (let spare = down(room - sum(zero)); spare >= step; spare -= step) {
      const i = toZero.map((n, k) => n - zero[k]).reduce((best, v, k, xs) => (v > xs[best] ? k : best), 0);
      zero[i] += step;
    }
  }
  // 2. Then toward the cushion with what is left: all of it when it fits, else shared.
  //    A cushion-only top-up under the smallest move is not worth a transfer.
  const left = room - sum(zero);
  const rest = toCushion.map((n, i) => Math.max(0, n - zero[i]));
  const fits = sum(rest.map(up)) <= left;
  const r = sum(rest);
  const extra = rest.map((n) => (fits ? up(n) : r > 0 ? down((n * left) / r) : 0));
  const amounts = zero.map((zr, i) => (zr > 0 || extra[i] >= DEBT_PLAN.minMove ? zr + extra[i] : 0));
  accts.forEach((a, i) => {
    const amt = amounts[i];
    if (amt < step) return;
    s.bal[ctx.J!] -= amt;
    s.bal[a] = (s.bal[a] ?? 0) + amt;
    if (moves) moves.push({ date: d, kind: "lend", from: "Joint", to: a === ctx.G ? "Gino" : "Xinyan", amount: amt, overdue: false });
  });
}

/** The most `acct` can send to the cards today and still keep its cushion ahead. */
function capacity(ctx: Ctx, s: SimState, d: string, acct: string): number {
  const owed = s.cards.reduce((t, c) => t + Math.max(0, c.balance + c.accrued), 0);
  let hi = Math.min((s.bal[acct] ?? 0) - ctx.cushion, owed);
  if (hi < DEBT_PLAN.minMove) return 0;
  const ok = (m: number) => {
    const t = cloneState(s);
    payCards(t, acct, m, d, "Gino", null);
    const low = lookAheadLows(ctx, t, d, DEBT_PLAN.lookAheadDays);
    return (low[acct] ?? 0) >= ctx.cushion && (!ctx.J || (low[ctx.J] ?? 0) >= 0);
  };
  if (ok(hi)) return roundDown(hi, owed);
  let lo = 0;
  for (let i = 0; i < 16 && hi - lo > 1; i++) {
    const mid = (lo + hi) / 2;
    if (ok(mid)) lo = mid;
    else hi = mid;
  }
  return roundDown(lo, owed);
}
const roundDown = (amount: number, owed: number) => {
  // Paying a card off exactly is worth the odd cents; otherwise round down.
  if (amount >= owed - 0.005) return Math.round(owed * 100) / 100;
  const r = Math.floor(amount / DEBT_PLAN.roundTo) * DEBT_PLAN.roundTo;
  return r >= DEBT_PLAN.minMove ? r : 0;
};

// ── building the plan ─────────────────────────────────────────────────────────

/** The median of Gino's last three real paychecks, or null. */
function recentCheck(data: AppData, acctId: string, today: string, moved: ReadonlySet<string>, expected: number): number | null {
  const amounts = data.transactions
    .filter((t) => t.type === "income" && t.accountId === acctId && !t.pending && !moved.has(t.id) && t.amount >= expected * 0.6 && t.date <= today && daysBetween(t.date, today) <= 75)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 3)
    .map((t) => t.amount)
    .sort((a, b) => a - b);
  if (!amounts.length) return null;
  return amounts[Math.floor(amounts.length / 2)];
}

interface Built {
  ctx: Ctx;
  init: SimState;
  paydayMarks: { date: string; person: Person; acct: string }[];
}

function buildCtx(data: AppData, now: Date, checkOverride: Map<string, number>): Built | null {
  const today = isoDate(now);
  const gAcct = checkingOf(data.accounts, "Gino");
  const xAcct = checkingOf(data.accounts, "Xinyan");
  if (!gAcct || !xAcct) return null;
  const jAcct = checkingOf(data.accounts, "Joint") ?? null;
  const G = gAcct.id;
  const X = xAcct.id;
  const J = jAcct?.id ?? null;
  const personOf = (acct: string | undefined): Person | null => (acct === G ? "Gino" : acct === X ? "Xinyan" : null);
  const moved = transferIds(data.transactions);
  const cards = planCards(data);
  const cardByAccount = new Map(cards.filter((c) => c.account).map((c) => [c.account!.id, c]));
  const evidence = billEvidence(data, now);

  const days = new Map<string, Day>();
  const dayAt = (d: string): Day => {
    let x = days.get(d);
    if (!x) days.set(d, (x = { bills: [], pays: [], spend: {}, fund: false }));
    return x;
  };
  const end = addDaysISO(today, DEBT_PLAN.horizonDays + DEBT_PLAN.lookAheadDays + 2);
  const firstMonth = monthKeyOfISO(addDaysISO(today, -25));
  const lastMonth = monthKeyOfISO(end);
  const months: string[] = [];
  for (let mk = firstMonth; mk <= lastMonth; mk = shiftMonth(mk, 1)) months.push(mk);
  const paydayMarks: Built["paydayMarks"] = [];
  const jointBills: { date: string; amount: number }[] = [];

  for (const mk of months) {
    const [y, m] = mk.split("-").map(Number);
    // Pay.
    for (const e of monthlySchedule(data.recurring, mk, data.transactions, data.debts).entries) {
      if (e.direction !== "in" || !e.recurringId) continue;
      const r = data.recurring.find((x) => x.id === e.recurringId);
      const person = personOf(r?.accountId);
      if (!r || !person) continue;
      const date = dateInMonth(mk, Math.max(1, e.day));
      const amount = checkOverride.get(r.id) ?? e.amount;
      // Has it landed? Income on that account near the date, about the size expected.
      const landedTx = data.transactions.find(
        (t) =>
          t.type === "income" &&
          t.accountId === r.accountId &&
          !moved.has(t.id) &&
          t.amount >= e.amount * 0.5 &&
          t.date <= today &&
          Math.abs(daysBetween(t.date, date)) <= 4,
      );
      if (landedTx) {
        if (daysBetween(landedTx.date, today) <= 3) paydayMarks.push({ date: landedTx.date, person, acct: r.accountId! });
        continue;
      }
      if (daysBetween(date, today) > 4) continue; // long past and never seen: not counted
      const on = date < today ? today : date;
      if (on > end) continue;
      dayAt(on).pays.push({ acct: r.accountId!, person, amount, landed: false });
    }
    // Bills — the calendar, which already knows which are paid.
    const cal = monthCalendar(data.recurring, data.transactions, now, y, m - 1, data.debts);
    for (const b of cal.bills) {
      if (b.paid) continue;
      const r = b.recurringId ? data.recurring.find((x) => x.id === b.recurringId) : undefined;
      if (!r?.accountId) continue;
      const due = dueOn(cal, b);
      if (due > end) continue;
      if (due < today) {
        // Overdue: still owed unless the ledger shows it went out unlinked.
        if (daysBetween(due, today) > 20) continue;
      }
      if (due <= addDaysISO(today, 3)) {
        const ev = evidence({ recurringId: b.recurringId, name: b.name, amount: b.amount, due });
        if (ev.payingNow || ev.maybeAlreadyPaid) continue;
      }
      const on = due < today ? today : due;
      const card = cardByAccount.get(r.accountId);
      if (card) dayAt(on).bills.push({ acct: r.accountId, amount: b.amount, card: card.debt.id });
      else if (r.accountId === G || r.accountId === X || r.accountId === J) {
        dayAt(on).bills.push({ acct: r.accountId, amount: b.amount });
        if (r.accountId === J) jointBills.push({ date: on, amount: b.amount });
      }
    }
  }

  // Subscriptions billed straight to a card: projected monthly on the day they last
  // charged, at the same amount. They are not bills in the table, and they still grow
  // the card balance every month.
  for (const c of cards) {
    if (!c.account) continue;
    const seen = new Set<string>();
    const recent = data.transactions
      .filter(
        (t) =>
          t.accountId === c.account!.id &&
          t.type === "expense" &&
          !t.pending &&
          (t.categoryId === "subscriptions" || t.categoryId === "bills") &&
          daysBetween(t.date, today) <= 35 &&
          daysBetween(t.date, today) >= 0,
      )
      .sort((a, b) => b.date.localeCompare(a.date));
    for (const t of recent) {
      const key = (t.description || "").toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      for (let mk = shiftMonth(monthKeyOfISO(t.date), 1); mk <= lastMonth; mk = shiftMonth(mk, 1)) {
        const on = dateInMonth(mk, dayOf(t.date));
        if (on <= today || on > end) continue;
        dayAt(on).bills.push({ acct: c.account.id, amount: t.amount, card: c.debt.id });
      }
    }
  }

  // Everyday spending, out of checking: this week's remainder, then the weekly plan.
  const week = planWeek(data, now);
  for (let d = today; d <= end; d = addDaysISO(d, 1)) {
    let perDay: number;
    if (d <= week.to) perDay = week.daysLeft > 0 ? Math.max(0, week.left) / week.daysLeft : 0;
    else {
      const ws = weekOf(d).start;
      perDay = planForWeek(ws, data.weekPlans ?? [], data).total / 7;
    }
    if (perDay <= 0) continue;
    const dd = dayAt(d);
    dd.spend[G] = (dd.spend[G] ?? 0) + perDay * DEBT_PLAN.spendShareGino;
    dd.spend[X] = (dd.spend[X] ?? 0) + perDay * (1 - DEBT_PLAN.spendShareGino);
  }

  // Joint funding days: Gino's month-end payday each month (the 24th on), else the
  // last payday of the month, from either of them.
  const fundDates: string[] = [];
  if (J) {
    for (const mk of months) {
      const paysInTail = [...days.entries()]
        .filter(([d, x]) => monthKeyOfISO(d) === mk && dayOf(d) >= 24 && x.pays.length)
        .map(([d, x]) => ({ d, gino: x.pays.some((p) => p.person === "Gino") }))
        .sort((a, b) => a.d.localeCompare(b.d));
      const pick = [...paysInTail].reverse().find((p) => p.gino) ?? paysInTail[paysInTail.length - 1];
      if (pick && pick.d >= today) fundDates.push(pick.d);
    }
    fundDates.sort();
  }
  const fundNeed = new Map<string, number>();
  for (let i = 0; i < fundDates.length; i++) {
    const f = fundDates[i];
    const next = fundDates[i + 1] ?? addDaysISO(f, 31);
    fundNeed.set(f, jointBills.filter((b) => b.date >= f && b.date < next).reduce((s, b) => s + b.amount, 0));
    dayAt(f).fund = true;
  }

  // The starting state: live balances; each card at what it owes now, processing included.
  const bal: Record<string, number> = { [G]: gAcct.balance, [X]: xAcct.balance };
  if (J && jAcct) bal[J] = jAcct.balance;
  const simCards: SimCard[] = cards.map(({ debt, account, cfg }) => {
    const owner = account?.owner ?? "Gino";
    const payer = owner === "Xinyan" ? X : G;
    const pending = account ? pendingOn(data.transactions, account.id) : 0;
    const statementDay = cfg?.statementDay ?? 1;
    // What has been paid since the last statement, read off checking ("payment to CRD ####").
    const lastStmt = (() => {
      const thisMonth = dateInMonth(monthKeyOfISO(today), statementDay);
      return thisMonth <= today ? thisMonth : dateInMonth(shiftMonth(monthKeyOfISO(today), -1), statementDay);
    })();
    const l4 = cfg?.last4 ?? last4In(debt.name);
    const paidSince = l4
      ? data.transactions
          .filter((t) => (t.accountId === G || t.accountId === X || t.accountId === J) && t.date > lastStmt && t.date <= today && cardPaymentLast4(t) === l4)
          .reduce((s, t) => s + t.amount, 0)
      : 0;
    const balance = (account ? account.balance : debt.balance) + pending;
    return {
      debtId: debt.id,
      label: cardLabel(owner),
      payer,
      last4: l4,
      balance,
      rate: (debt.apr ?? 0) / 100 / 365,
      statementDay,
      dueDay: cfg?.dueDay ?? 28,
      accrued: 0,
      paidSince,
      minDue: debt.minPayment ?? (balance > 0.5 ? Math.max(25, Math.floor(balance * 0.01)) : 0),
      zeroOn: balance <= 0.5 ? today : null,
    };
  });

  // Joint must cover its own bills until the first funding day. If it cannot, top it
  // up today — split the same way — so rent never waits on a payday.
  if (J) {
    const firstFund = fundDates[0] ?? addDaysISO(today, 31);
    const before = jointBills.filter((b) => b.date >= today && b.date < firstFund).reduce((s, b) => s + b.amount, 0);
    if ((bal[J] ?? 0) < before) {
      fundNeed.set(today, before);
      dayAt(today).fund = true;
    }
  }

  return {
    ctx: { today, days, G, X, J, fundNeed, cushion: DEBT_PLAN.cushion },
    init: { bal, cards: simCards },
    paydayMarks,
  };
}

export function cardLabel(owner: AccountOwner): string {
  return owner === "Joint" ? "Joint card" : `${owner}'s card`;
}

interface RunResult {
  moves: PlanMove[];
  zeroOn: Map<string, string | null>;
  debtFreeOn: string | null;
  lows: Record<string, { low: number; on: string }>;
}

function run(data: AppData, b: Built): RunResult {
  const { ctx, init, paydayMarks } = b;
  const s = cloneState(init);
  const moves: PlanMove[] = [];
  // Filled in on the first day, after any lend: a low is what the plan's moves leave.
  const lows: Record<string, { low: number; on: string }> = {};
  const end = addDaysISO(ctx.today, DEBT_PLAN.horizonDays);
  let debtFreeOn: string | null = s.cards.every((c) => c.balance <= 0.5) ? ctx.today : null;

  // A payday in the last few days whose money has landed and that no card payment has
  // followed yet: its move is still to make, so it is made "today".
  const owedToday = new Set<Person>();
  for (const p of paydayMarks) {
    const paidSince = data.transactions.some((t) => t.accountId === p.acct && t.date >= p.date && cardPaymentLast4(t) !== null);
    if (!paidSince) owedToday.add(p.person);
  }

  for (let d = ctx.today; d <= end; d = addDaysISO(d, 1)) {
    // Lending is planned only as far ahead as the plan looks; past that it is a guess.
    if (daysBetween(ctx.today, d) < DEBT_PLAN.lookAheadDays) lendFromJoint(ctx, s, d, moves);
    if (d === ctx.today) for (const [k, v] of Object.entries(s.bal)) lows[k] = { low: v, on: d };
    stepDay(ctx, s, d, moves);
    const day = ctx.days.get(d);
    const payers = new Set<Person>(day ? day.pays.map((p) => p.person) : []);
    if (d === ctx.today) for (const p of owedToday) payers.add(p);
    for (const person of PERSONS) {
      if (!payers.has(person)) continue;
      const acct = person === "Gino" ? ctx.G : ctx.X;
      const amt = capacity(ctx, s, d, acct);
      if (amt > 0) payCards(s, acct, amt, d, person, moves);
    }
    if (!debtFreeOn && s.cards.length && s.cards.every((c) => c.balance <= 0.5)) debtFreeOn = d;
    if (daysBetween(ctx.today, d) <= 30)
      for (const [k, v] of Object.entries(s.bal)) if (v < lows[k].low) lows[k] = { low: v, on: d };
  }
  for (const m of moves) m.overdue = m.date < ctx.today;
  return { moves, zeroOn: new Map(s.cards.map((c) => [c.debtId, c.zeroOn])), debtFreeOn, lows };
}

// ── the week ──────────────────────────────────────────────────────────────────

/**
 * This week's spending against the weekly plan (Sunday to Saturday, the app's week).
 * The week the plan started in is counted from the start day, its target prorated, so
 * the spending before the plan does not sit on the first week.
 */
export function planWeek(data: AppData, now: Date, weekStartISO?: string): PlanWeek {
  const today = isoDate(now);
  const w = weekOf(weekStartISO ?? today);
  const from = w.start < DEBT_PLAN.start && w.end >= DEBT_PLAN.start ? DEBT_PLAN.start : w.start;
  const to = w.end;
  const total = daysBetween(from, to) + 1;
  const share = total / 7;
  const plan = planForWeek(w.start, data.weekPlans ?? [], data);
  const planByLine = new Map(plan.lines.map((l) => [l.key, l.plan * share]));
  const spentByLine = spentByLineBetween(data, from, to);
  const groups: PlanGroup[] = SPEND_GROUPS.map((g) => ({
    key: g.key,
    label: g.label,
    note: g.note,
    target: round2(g.lines.reduce((s, k) => s + (planByLine.get(k) ?? 0), 0)),
    spent: round2(Math.max(0, g.lines.reduce((s, k) => s + (spentByLine.get(k) ?? 0), 0))),
  }));
  const target = round2(groups.reduce((s, g) => s + g.target, 0));
  const spent = round2(groups.reduce((s, g) => s + g.spent, 0));
  const left = round2(target - spent);
  const isThis = today >= from && today <= to;
  const elapsed = today < from ? 0 : today > to ? total : daysBetween(from, today) + 1;
  const paceTarget = round2(target * (elapsed / total));
  const daysLeft = today > to ? 0 : today < from ? total : daysBetween(today, to) + 1;
  // Each day is "spent through today" minus "spent through yesterday", by the week's own
  // rule. Money back can only be counted against what the window spent, so working out a
  // day on its own would drop a refund that lands on a quiet day; differences of the
  // running total cannot, and the seven days add up to the week to the cent.
  const days: PlanDay[] = [];
  let through = 0;
  for (let d = w.start; d <= to; d = addDaysISO(d, 1)) {
    if (d < from) {
      days.push({ date: d, spent: null });
      continue;
    }
    const cum = d === to ? spent : groupsSpent(spentByLineBetween(data, from, d));
    days.push({ date: d, spent: round2(cum - through) });
    through = cum;
  }
  const todayRow = days.find((x) => x.date === today);
  return {
    from,
    to,
    partial: from !== w.start,
    daily: round2(plan.total / 7),
    days,
    todaySpent: isThis ? (todayRow?.spent ?? 0) : null,
    vsPlan: round2(paceTarget - spent),
    target,
    spent,
    left,
    paceTarget,
    overPace: isThis && spent > paceTarget ? round2(spent - paceTarget) : 0,
    daysLeft,
    perDay: daysLeft > 0 ? round2(Math.max(0, left) / daysLeft) : null,
    groups,
  };
}
const round2 = (n: number) => Math.round(n * 100) / 100;

/** Spending on each budget line between two dates, with traced money back taken off. */
function spentByLineBetween(data: AppData, from: string, to: string): Map<string, number> {
  const byCat = spentByCategoryBetween(data.transactions, from, to);
  const byLine = new Map(LEAN_VARIABLE.map((l) => [l.key, lineSpent(l, byCat)]));
  const back = moneyBackOf(data, from, to, totalOf(byLine));
  for (const mb of back) if (mb.line && mb.counted > 0) byLine.set(mb.line, (byLine.get(mb.line) ?? 0) - mb.counted);
  return byLine;
}
const totalOf = (m: Map<string, number>) => [...m.values()].reduce((s, v) => s + v, 0);
/** The week's own total: each group floored at $0, as planWeek's `spent` is. */
const groupsSpent = (byLine: Map<string, number>) =>
  round2(SPEND_GROUPS.reduce((s, g) => s + round2(Math.max(0, g.lines.reduce((t, k) => t + (byLine.get(k) ?? 0), 0))), 0));

// ── the view ──────────────────────────────────────────────────────────────────

export function debtPlan(data: AppData, now: Date): DebtPlanView | null {
  const today = isoDate(now);
  const base = buildCtx(data, now, new Map());
  if (!base) return null;
  const r = run(data, base);

  // The "if" run: Gino's paycheck at its recent real size, when that is bigger than
  // the planned figure. The plan itself stays on the planned figure (the household's
  // floor); this only says what bigger checks would do.
  const moved = transferIds(data.transactions);
  const gRow = data.recurring.find((x) => x.active && x.direction === "in" && x.accountId === base.ctx.G);
  const planned = gRow ? gRow.amount : null;
  const recent = gRow ? recentCheck(data, base.ctx.G, today, moved, gRow.amount) : null;
  const ifCheck = planned !== null && recent !== null && recent > planned + 50 ? Math.round(recent) : null;
  let rIf: RunResult | null = null;
  if (ifCheck !== null && gRow) {
    // A semimonthly row is two checks a month; the schedule splits the row's amount
    // across its days, so the override is per check and set on the row the same way.
    const perMonth = ifCheck * (gRow.dueDays?.length ?? 2);
    const b2 = buildCtx(data, now, new Map([[gRow.id, perMonth / (gRow.dueDays?.length ?? 2)]]));
    if (b2) rIf = run(data, b2);
  }

  const cards = planCards(data);
  const planCardsOut: PlanCard[] = cards.map(({ debt, account }, i) => {
    const pending = account ? pendingOn(data.transactions, account.id) : 0;
    const owner = account?.owner ?? "Gino";
    const zeroOn = r.zeroOn.get(debt.id) ?? null;
    const zIf = rIf ? (rIf.zeroOn.get(debt.id) ?? null) : null;
    return {
      debtId: debt.id,
      label: cardLabel(owner),
      owner,
      accountId: account?.id ?? null,
      balance: round2((account ? account.balance : debt.balance) + pending),
      pending: round2(pending),
      apr: debt.apr ?? 0,
      order: i + 1,
      zeroOn,
      zeroOnIf: zIf && zIf !== zeroOn ? zIf : null,
    };
  });
  const debtLeft = round2(planCardsOut.reduce((s, c) => s + c.balance, 0));

  // Progress since the start day, from the cards' own side of the ledger: what was paid
  // to them and what was charged to them.
  let paid = 0;
  let charged = 0;
  const cardAccts = new Set(cards.map((c) => c.account?.id).filter(Boolean) as string[]);
  for (const t of data.transactions) {
    if (!t.accountId || !cardAccts.has(t.accountId) || t.date < DEBT_PLAN.start) continue;
    if (t.type === "income") {
      if (!t.pending) paid += t.amount;
    } else charged += t.amount;
  }
  const startDebt = round2(debtLeft + paid - charged);

  const accounts: CushionLine[] = [];
  for (const owner of ["Gino", "Xinyan", "Joint"] as AccountOwner[]) {
    const a = checkingOf(data.accounts, owner);
    if (!a) continue;
    const lw = r.lows[a.id] ?? { low: a.balance, on: today };
    const floor = owner === "Joint" ? 0 : DEBT_PLAN.cushion;
    accounts.push({ owner, accountId: a.id, balance: round2(a.balance), low: round2(lw.low), lowOn: lw.on, floor, ok: lw.low >= floor - 0.5 });
  }

  const moves = r.moves.filter((m) => m.amount >= 1).sort((a, b) => a.date.localeCompare(b.date) || kindRank(a.kind) - kindRank(b.kind));
  return {
    today,
    start: DEBT_PLAN.start,
    cushion: DEBT_PLAN.cushion,
    debtLeft,
    paidSinceStart: round2(paid),
    chargedSinceStart: round2(charged),
    startDebt,
    cards: planCardsOut,
    moves,
    nextMove: moves[0] ?? null,
    debtFreeOn: r.debtFreeOn,
    debtFreeOnIf: rIf && rIf.debtFreeOn !== r.debtFreeOn ? rIf.debtFreeOn : null,
    plannedCheck: planned,
    ifCheck,
    accounts,
    week: planWeek(data, now),
  };
}
const kindRank = (k: MoveKind) => (k === "lend" ? 0 : k === "minimum" ? 1 : k === "joint" ? 2 : 3);
