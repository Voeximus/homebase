// The debt-free plan — src/lib/debtPlan.ts.
//
// Every figure here is MADE UP: the repo is public. The shape is the household's — two
// personal checking accounts, a Joint account that pays rent, two cards — and the rules
// are the plan's: everyday spending from checking, a cushion kept, Joint funded on the
// month-end payday, and everything above the cushion sent to the cards in order.

import { describe, expect, it } from "vitest";
import type { Account, AppData, Debt, Recurring, Transaction, WeekPlan } from "../src/types";
import { DEBT_PLAN, debtPlan, planWeek } from "../src/lib/debtPlan";

const acct = (id: string, owner: Account["owner"], type: string, balance: number, sortOrder: number): Account => ({
  id,
  name: id,
  owner,
  type,
  balance,
  sortOrder,
  providerAccountId: `p-${id}`,
  createdAt: "2026-01-01",
});
const debt = (id: string, name: string, balance: number, apr: number, providerAccountId: string): Debt => ({
  id,
  name,
  balance,
  originalBalance: balance,
  apr,
  minPayment: 40,
  color: "#888",
  providerAccountId,
  createdAt: "2026-01-01",
});
const rec = (over: Partial<Recurring> & Pick<Recurring, "id" | "name" | "amount" | "direction" | "cadence">): Recurring => ({
  active: true,
  createdAt: "2026-01-01",
  ...over,
});
let seq = 0;
const tx = (date: string, amount: number, over: Partial<Transaction> = {}): Transaction => ({
  id: `t${++seq}`,
  date,
  amount,
  type: "expense",
  categoryId: "groceries",
  description: "Corner Market",
  createdAt: date,
  ...over,
});

function household(over: Partial<AppData> = {}): AppData {
  const accounts = [
    acct("g", "Gino", "checking", 1000, 1),
    acct("x", "Xinyan", "checking", 800, 2),
    acct("j", "Joint", "checking", 100, 3),
    acct("cx", "Xinyan", "credit", 6000, 4),
    acct("cg", "Gino", "credit", 2500, 5),
  ];
  const debts = [
    // Gino's card is listed first on purpose: the order must come from CARD_ORDER.
    debt("dg", "Credit card (…4728)", 2500, 20, "p-cg"),
    debt("dx", "Xinyan card (…6813)", 6000, 22, "p-cx"),
  ];
  const recurring = [
    rec({ id: "gpay", name: "Gino paycheck", amount: 1000, direction: "in", cadence: "semimonthly", dueDays: [15, 31], accountId: "g" }),
    rec({ id: "xpay", name: "Xinyan paycheck", amount: 900, direction: "in", cadence: "biweekly", anchorDate: "2026-12-11", dueDays: [11, 25], accountId: "x" }),
    rec({ id: "rent", name: "Rent", amount: 1200, direction: "out", cadence: "monthly", dueDays: [1], accountId: "j", categoryId: "housing" }),
    rec({ id: "phone", name: "Phone", amount: 50, direction: "out", cadence: "monthly", dueDays: [20], accountId: "g" }),
  ];
  const transactions = [
    // Gino's month-end check, landed early.
    tx("2026-11-30", 1000, { accountId: "g", type: "income", categoryId: "salary", description: "Payroll" }),
    // December's rent, already paid and linked, so nothing is owed on the 1st.
    tx("2026-12-01", 1200, { accountId: "j", categoryId: "housing", appliesTo: { kind: "bill", recurringId: "rent", monthKey: "2026-12", day: 1 } }),
  ];
  const weekPlans: WeekPlan[] = [
    { id: "w", weekStart: "2026-11-29", lines: { groceries: 70, gas: 35, household: 10, pets: 10, dining: 10, misc: 5 } },
  ];
  return { transactions, debts, goals: [], categories: [], accounts, recurring, paidBills: [], merchantRules: [], foods: [], weekPlans, ...over };
}

const NOW = new Date(2026, 11, 3); // Thu Dec 3, 2026

describe("debtPlan", () => {
  it("orders the cards by CARD_ORDER, not by the table", () => {
    const v = debtPlan(household(), NOW)!;
    expect(v.cards.map((c) => c.label)).toEqual(["Xinyan's card", "Gino's card"]);
    expect(v.cards[0].order).toBe(1);
    expect(v.debtLeft).toBe(8500);
  });

  it("sends what is above the cushion on a payday, to the first card, in round amounts", () => {
    const v = debtPlan(household(), NOW)!;
    const first = v.moves.find((m) => m.kind === "card")!;
    expect(first.to).toBe("Xinyan's card");
    // Round, unless it is the payment that clears the card (then it is the exact balance).
    const clears = v.cards[0].zeroOn === first.date;
    if (!clears) expect(first.amount % DEBT_PLAN.roundTo).toBe(0);
    expect(first.amount).toBeGreaterThanOrEqual(DEBT_PLAN.minMove);
    // On a payday — or today, for a payday whose money has landed and not moved yet.
    expect(["2026-12-03", "2026-12-11", "2026-12-15"]).toContain(first.date);
  });

  it("keeps every personal account at or above the cushion once the plan's moves are made", () => {
    const v = debtPlan(household(), NOW)!;
    for (const a of v.accounts) {
      if (a.owner === "Joint") expect(a.low).toBeGreaterThanOrEqual(0);
      else expect(a.low).toBeGreaterThanOrEqual(DEBT_PLAN.cushion - 0.5);
    }
  });

  it("funds Joint for next month's rent on Gino's month-end payday, split by the plan's share", () => {
    const v = debtPlan(household(), NOW)!;
    const joint = v.moves.filter((m) => m.kind === "joint" && m.date === "2026-12-31");
    const total = joint.reduce((s, m) => s + m.amount, 0);
    // Rent 1200 + the buffer − what Joint already holds (100).
    expect(total).toBe(1200 + DEBT_PLAN.jointBuffer - 100);
    const gino = joint.find((m) => m.from === "Gino")!.amount;
    expect(gino).toBe(Math.ceil(total * DEBT_PLAN.jointShareGino));
  });

  it("never lets a card go unpaid past its due date: the minimum, two days before", () => {
    // Xinyan's card absorbs every payday; Gino's card gets nothing in its cycle.
    const v = debtPlan(household(), NOW)!;
    const min = v.moves.find((m) => m.kind === "minimum" && m.to === "Gino's card");
    expect(min?.date).toBe("2026-12-17");
    expect(min?.from).toBe("Gino");
  });

  it("does not ask for a minimum a payment this cycle already covered", () => {
    const paid = tx("2026-11-25", 60, { accountId: "g", description: "Online Banking payment to CRD 4728", categoryId: "bills" });
    const data = household();
    data.transactions.push(paid);
    const v = debtPlan(data, NOW)!;
    expect(v.moves.find((m) => m.kind === "minimum" && m.to === "Gino's card" && m.date === "2026-12-17")).toBeUndefined();
  });

  it("reaches $0 on the first card before the second, and says when", () => {
    const v = debtPlan(household(), NOW)!;
    const [a, b] = v.cards;
    expect(a.zeroOn).not.toBeNull();
    expect(b.zeroOn).not.toBeNull();
    expect(a.zeroOn! <= b.zeroOn!).toBe(true);
    expect(v.debtFreeOn).toBe(b.zeroOn);
  });

  describe("Joint lends to a checking account that would dip before payday", () => {
    // Joint with room to spare and no bills of its own before its month-end top-up
    // (rent is paid for December); the personal accounts set per test.
    const withBalances = (g: number, x: number, j: number) => {
      const data = household();
      data.accounts = data.accounts.map((a) =>
        a.id === "g" ? { ...a, balance: g } : a.id === "x" ? { ...a, balance: x } : a.id === "j" ? { ...a, balance: j } : a,
      );
      return data;
    };
    const lends = (v: NonNullable<ReturnType<typeof debtPlan>>) => v.moves.filter((m) => m.kind === "lend");
    const lowOf = (v: NonNullable<ReturnType<typeof debtPlan>>, owner: string) => v.accounts.find((a) => a.owner === owner)!.low;

    it("tops the account up to its cushion when Joint can afford it, today, in whole $10s", () => {
      const v = debtPlan(withBalances(1000, 50, 1500), NOW)!;
      const l = lends(v);
      expect(l).toHaveLength(1);
      expect(l[0]).toMatchObject({ date: "2026-12-03", from: "Joint", to: "Xinyan" });
      expect(l[0].amount % DEBT_PLAN.roundTo).toBe(0);
      expect(lowOf(v, "Xinyan")).toBeGreaterThanOrEqual(DEBT_PLAN.cushion - 0.5);
    });

    it("lends only what Joint holds above its own bills and its lending floor", () => {
      const v = debtPlan(withBalances(1000, 50, 250), NOW)!;
      const total = lends(v).reduce((t, m) => t + m.amount, 0);
      expect(total).toBeGreaterThan(0);
      expect(total).toBeLessThanOrEqual(250 - DEBT_PLAN.jointLendFloor);
      // Short of the cushion, but never below $0.
      expect(lowOf(v, "Xinyan")).toBeGreaterThanOrEqual(0);
    });

    it("keeps both accounts above $0 before it moves either toward the cushion", () => {
      const v = debtPlan(withBalances(50, 50, 400), NOW)!;
      expect(lends(v).map((m) => m.to).sort()).toEqual(["Gino", "Xinyan"]);
      expect(lowOf(v, "Gino")).toBeGreaterThanOrEqual(0);
      expect(lowOf(v, "Xinyan")).toBeGreaterThanOrEqual(0);
    });

    it("shares all of Joint's room at once when it cannot cover both dips", () => {
      const v = debtPlan(withBalances(50, 50, 300), NOW)!;
      const l = lends(v);
      expect(l.map((m) => m.to).sort()).toEqual(["Gino", "Xinyan"]);
      expect(l.every((m) => m.date === "2026-12-03")).toBe(true);
      expect(l.reduce((t, m) => t + m.amount, 0)).toBe(300 - DEBT_PLAN.jointLendFloor);
    });

    it("lends nothing when every account keeps its cushion on its own", () => {
      expect(lends(debtPlan(household(), NOW)!)).toEqual([]);
    });
  });

  it("counts charges still processing on a card as owed", () => {
    const data = household();
    data.transactions.push(tx("2026-12-02", 25, { accountId: "cx", pending: true, categoryId: "dining" }));
    const v = debtPlan(data, NOW)!;
    expect(v.cards[0].balance).toBe(6025);
    expect(v.cards[0].pending).toBe(25);
  });
});

describe("planWeek", () => {
  it("counts the plan's first week from the start day, its target prorated", () => {
    const w = planWeek(household(), NOW);
    expect(w.from).toBe(DEBT_PLAN.start);
    expect(w.to).toBe("2026-12-05");
    expect(w.partial).toBe(true);
    // 140 a week, 4 of its 7 days.
    expect(w.target).toBe(80);
  });

  it("groups the budget lines into the four spending groups", () => {
    const data = household();
    data.transactions.push(tx("2026-12-02", 30, { accountId: "x", categoryId: "groceries" }));
    data.transactions.push(tx("2026-12-03", 12, { accountId: "g", categoryId: "pets" }));
    const w = planWeek(data, NOW);
    const by = Object.fromEntries(w.groups.map((g) => [g.key, g.spent]));
    expect(by.groceries).toBe(30);
    expect(by.home).toBe(12);
    expect(w.spent).toBe(42);
    // Two of the four days gone: half the target is the pace.
    expect(w.paceTarget).toBe(40);
    expect(w.overPace).toBe(2);
  });

  it("does not count spending from before the plan in its first week", () => {
    const data = household();
    data.transactions.push(tx("2026-11-30", 500, { accountId: "g", categoryId: "household" }));
    expect(planWeek(data, NOW).spent).toBe(0);
  });

  it("states the plan as one number a day: the week's plan over seven", () => {
    // 140 a week. The Plan, Profile and the projection all read this one figure.
    expect(planWeek(household(), NOW).daily).toBe(20);
  });

  it("splits the week into days that add up to it, money back included", () => {
    const data = household();
    data.transactions.push(tx("2026-12-02", 30, { accountId: "x" }));
    // A day with only money back on it. Worked out on its own it would count nothing
    // (money back never takes a window below $0); it still has to come off the week.
    data.transactions.push(tx("2026-12-03", 10, { accountId: "x", type: "income", categoryId: "refund" }));
    const w = planWeek(data, NOW);
    expect(w.days.map((d) => d.date)).toEqual([
      "2026-11-29", "2026-11-30", "2026-12-01", "2026-12-02", "2026-12-03", "2026-12-04", "2026-12-05",
    ]);
    // Before the plan started: not counted, not zero.
    expect(w.days.slice(0, 3).map((d) => d.spent)).toEqual([null, null, null]);
    expect(w.days[3].spent).toBe(30);
    expect(w.days[4].spent).toBe(-10);
    expect(w.spent).toBe(20);
    expect(w.days.reduce((s, d) => s + (d.spent ?? 0), 0)).toBeCloseTo(w.spent, 2);
  });

  it("knows today's spending and how the week stands against the plan so far", () => {
    const data = household();
    data.transactions.push(tx("2026-12-02", 15, { accountId: "x" }));
    data.transactions.push(tx("2026-12-03", 50, { accountId: "g", categoryId: "dining" }));
    const w = planWeek(data, NOW);
    expect(w.todaySpent).toBe(50);
    // Two days in at 20 a day is 40; 65 spent is 25 over.
    expect(w.vsPlan).toBe(-25);
    // A week that is not this one has no "today".
    expect(planWeek(data, NOW, "2026-11-22").todaySpent).toBeNull();
  });
});
