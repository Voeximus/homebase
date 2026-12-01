import { useState } from "react";
import { Wallet, HeartPulse } from "lucide-react";
import { TabNav, type TabKey } from "./TabNav";
import { PlanTab } from "../goal/PlanTab";
import { SpendingTab } from "../goal/SpendingTab";
import { weekCharges } from "../goal/spendingVM";
import { debtPlan, weekHistory } from "../../lib/debtPlan";
import type { AppData, Transaction } from "../../types";
import { ActivityTab, type ActivityVM } from "./ActivityTab";
import { ProfileTab, type ProfileVM } from "./ProfileTab";
import { BillsSheet } from "./BillsSheet";
import { CategorySheet, type EnvelopeVM } from "./CategorySheet";
import { OwedSheet } from "./OwedSheet";
import type { HomeVM } from "./vm";
import type { Recurring } from "../../types";

// ── The debt-free plan, on an invented household (dev-only, like everything here). ──
const PLAN_NOW = new Date(2026, 11, 3);
let labSeq = 0;
const ltx = (date: string, amount: number, categoryId: string, accountId: string, over: Partial<Transaction> = {}): Transaction => ({
  id: `lab${++labSeq}`, date, amount, type: "expense", categoryId, description: over.description ?? "Corner Market", accountId, createdAt: date, ...over,
});
const PLAN_DATA: AppData = {
  accounts: [
    { id: "g", name: "Checking", owner: "Gino", type: "checking", balance: 640, sortOrder: 1, providerAccountId: "p-g", createdAt: "" },
    { id: "x", name: "Checking", owner: "Xinyan", type: "checking", balance: 520, sortOrder: 2, providerAccountId: "p-x", createdAt: "" },
    { id: "j", name: "Joint", owner: "Joint", type: "checking", balance: 1500, sortOrder: 3, providerAccountId: "p-j", createdAt: "" },
    { id: "cx", name: "Card", owner: "Xinyan", type: "credit", balance: 2900, sortOrder: 4, providerAccountId: "p-cx", createdAt: "" },
    { id: "cg", name: "Card", owner: "Gino", type: "credit", balance: 2400, sortOrder: 5, providerAccountId: "p-cg", createdAt: "" },
  ],
  debts: [
    { id: "dx", name: "Xinyan card (…6813)", balance: 2900, originalBalance: 2900, apr: 25, minPayment: 40, color: "#888", providerAccountId: "p-cx", createdAt: "" },
    { id: "dg", name: "Credit card (…4728)", balance: 2400, originalBalance: 2400, apr: 24, minPayment: 40, color: "#888", providerAccountId: "p-cg", createdAt: "" },
  ],
  recurring: [
    { id: "gp", name: "Paycheck", amount: 1600, direction: "in", cadence: "semimonthly", dueDays: [15, 31], accountId: "g", active: true, createdAt: "" },
    { id: "xp", name: "Paycheck", amount: 1100, direction: "in", cadence: "biweekly", anchorDate: "2026-12-11", dueDays: [11, 25], accountId: "x", active: true, createdAt: "" },
    { id: "rent", name: "Rent", amount: 1500, direction: "out", cadence: "monthly", dueDays: [1], accountId: "j", categoryId: "housing", active: true, createdAt: "" },
    { id: "phone", name: "Phone", amount: 60, direction: "out", cadence: "monthly", dueDays: [20], accountId: "g", categoryId: "utilities", active: true, createdAt: "" },
  ],
  transactions: [
    ltx("2026-12-01", 1500, "housing", "j", { appliesTo: { kind: "bill", recurringId: "rent", monthKey: "2026-12", day: 1 } }),
    ltx("2026-11-30", 1600, "salary", "g", { type: "income", description: "Payroll" }),
    ltx("2026-12-02", 64.2, "groceries", "x", { description: "Fresh Market" }),
    ltx("2026-12-02", 41.5, "transport", "g", { description: "Gas Station" }),
    ltx("2026-12-03", 18.75, "pets", "g", { description: "Pet Supply" }),
    ltx("2026-12-03", 12.4, "dining", "x", { description: "Coffee Shop" }),
    ltx("2026-11-24", 300, "groceries", "x"),
    ltx("2026-11-18", 210, "groceries", "x"),
  ],
  weekPlans: [{ id: "w", weekStart: "2026-10-25", lines: { groceries: 110, gas: 85, household: 15, pets: 15, dining: 20, misc: 5 } }],
  goals: [], categories: [], paidBills: [], merchantRules: [], foods: [],
};
const LAB_PLAN = debtPlan(PLAN_DATA, PLAN_NOW);
const LAB_SPENDING = LAB_PLAN
  ? { week: LAB_PLAN.week, history: weekHistory(PLAN_DATA, PLAN_NOW), charges: weekCharges(PLAN_DATA, LAB_PLAN.week) }
  : null;
import { monthCalendar } from "../../lib/schedule";

// ── Mock view-models. These live ONLY in this dev-only harness (App.tsx lazy-
//    loads it behind import.meta.env.DEV), so they never ship to production —
//    keeping the real email / bank / account masks out of the public bundle. ──
// Mock recurring rows so the lab's month calendar flips with realistic data
// (incl. the June→July step-downs: Mom 400→300, Rent concession→full).
const MOCK_RECURRING: Recurring[] = [
  { id: "rent", name: "Rent", amount: 1715, direction: "out", cadence: "monthly", active: true, dueDays: [1], variable: false, categoryId: "housing" } as Recurring,
  { id: "mom", name: "Mom", amount: 600, direction: "out", cadence: "monthly", active: true, dueDays: [15, 30], variable: false, categoryId: "other" } as Recurring,
  { id: "spotify", name: "Spotify", amount: 11.99, direction: "out", cadence: "monthly", active: true, dueDays: [10], variable: false, categoryId: "subscriptions" } as Recurring,
  { id: "verizon", name: "Verizon", amount: 83, direction: "out", cadence: "monthly", active: true, dueDays: [17], variable: false, categoryId: "utilities" } as Recurring,
  { id: "cardpay", name: "Card payment (…4728)", amount: 134, direction: "out", cadence: "monthly", active: true, dueDays: [15], variable: false, categoryId: "other", linkedDebtId: "card" } as Recurring,
  { id: "pay", name: "Paycheck", amount: 5975, direction: "in", cadence: "monthly", active: true, dueDays: [15, 31] } as Recurring,
];
const LAB_NOW = new Date(2026, 5, 30); // June 30 2026


const MOCK_ACTIVITY: ActivityVM = {
  spentThisWeek: 1136,
  processing: 144.43,
  months: [
    {
      monthKey: "2026-06",
      monthLabel: "June 2026",
      counted: 719,
      needsReview: 1,
      rows: [
        { id: "r1", merchant: "Sam's Club", catId: "groceries", amount: 229.81, fate: "envelope", badgeLabel: "→ Groceries" },
        { id: "r2", merchant: "QuikTrip", catId: "transport", amount: 9.07, fate: "envelope", badgeLabel: "→ Gas" },
        { id: "r3", merchant: "Verizon", catId: "utilities", amount: 83.0, fate: "skip", badgeLabel: "Bill · not in budget" },
        { id: "r4", merchant: "SQ *JOHNNY'S", catId: "other", amount: 18.4, fate: "review", badgeLabel: "Needs review" },
        { id: "r5", merchant: "Payroll", catId: "salary", amount: 991.0, fate: "income", badgeLabel: "Income · not in budget" },
      ],
    },
    {
      monthKey: "2026-05",
      monthLabel: "May 2026",
      counted: 642,
      needsReview: 0,
      rows: [
        { id: "m1", merchant: "Trader Joe's", catId: "groceries", amount: 58.51, fate: "envelope", badgeLabel: "→ Groceries" },
        { id: "m2", merchant: "Chevron", catId: "transport", amount: 41.2, fate: "envelope", badgeLabel: "→ Gas" },
        { id: "m3", merchant: "Spotify", catId: "subscriptions", amount: 14.04, fate: "skip", badgeLabel: "Bill · not in budget" },
      ],
    },
  ],
};

const MOCK_PROFILE: ProfileVM = {
  ownerName: "Demo",
  ownerColor: "#ef8136",
  email: "demo@example.com",
  bankName: "Bank of America",
  bankSub: "Connected · 2 logins",
  cardsSub: "…4728 + …6813 linked · auto-syncs",
  accounts: [
    { name: "Checking …4662", owner: "Gino", balance: 1306.67, dot: "#5b82b3" },
    { name: "SafeBalance …1211", owner: "Joint", balance: 15.48, dot: "#687180" },
    { name: "SafeBalance …0366", owner: "Xinyan", balance: 1000.0, dot: "#46d18a" },
  ],
  lang: "en",
  lens: "me",
  variableBills: [
    { id: "electric", name: "Electric (SRP)", icon: "electric", est: "~$89.92 · est. from last 3", on: true },
    { id: "verizon", name: "Verizon", icon: "phone", est: "~$82.83 · est. from last 3", on: true },
  ],
};

const ENV: EnvelopeVM = {
  key: "groceries",
  label: "Groceries",
  catId: "groceries",
  spent: 492.02,
  pending: 38.4,
  target: 500,
  txns: [
    { id: "a", name: "Sam's Club", dateLabel: "Wed, Jun 17", amount: 229.81 },
    { id: "b", name: "99 Ranch Market", dateLabel: "Tue, Jun 16", amount: 85.9 },
    { id: "c", name: "Safeway", dateLabel: "Wed, Jun 17", amount: 34.27 },
    { id: "d", name: "Fantuan Delivery", dateLabel: "Mon, Jun 8", amount: 9.99 },
  ],
};

// ── Mock data = Gino's real figures, so the look is verifiable without a login.
const HOME: HomeVM = {
  firepower: 1983,
  overspent: 0,
  payoff: { kind: "plan", date: "Oct '26", monthsToGo: 4, interest: 248, nextAmount: 991, nextDate: "Jun 30", overBy: 0 },
  deployedThisCycle: 0,
  cash: 2322,
  cashAccounts: 3,
  processing: 144.43,
  debtLeft: 5837,
  debtProgressPct: 31,
  budgetSpent: 719,
  budgetCycleLabel: "Jul 31 – Aug 14",
  budgetCycleDay: 6,
  budgetCycleDays: 15,
  budgetTarget: 1250,
  donut: [
    { catId: "groceries", amount: 392 },
    { catId: "other", amount: 90 },
    { catId: "dining", amount: 84 },
    { catId: "transport", amount: 83 },
    { catId: "shopping", amount: 70 },
  ],
  anomalyCount: 3,
  anomalyIds: [],
  anomalies: [],
  streakDay: 4,
  streakTotal: 90,
  spentThisWeek: 1136,
  recent: [
    { id: "1", merchant: "Sam's Club", catId: "groceries", sub: "Groceries · today", amount: 229.81 },
    { id: "2", merchant: "QuikTrip", catId: "transport", sub: "Gas · yesterday", amount: 9.07 },
    { id: "3", merchant: "Verizon", catId: "utilities", sub: "Bill · Jun 17", amount: 83 },
  ],
  bills: { left: 449, nextName: "Claude Pro", nextDate: "Jun 20" },
  owedToYou: 64.5,
  owedList: [
    { id: "o1", merchant: "Costco — Jay's half", amount: 64.5, dateLabel: "Tue, Jun 16", note: "group order", suggested: { id: "c1", label: "Zelle from Jay · Jun 22" } },
  ],
  owedSettled: [{ id: "o2", merchant: "Dinner — Sam's share", amount: 28.0, dateLabel: "Mon, Jun 9" }],
};

function TopBar() {
  return (
    <div
      className="flex items-center justify-between px-4 py-2.5"
      style={{ background: "#0b0f17" }}
    >
      <span
        className="flex items-center gap-2 rounded-full p-0.5 text-[12px]"
        style={{ background: "#141a24", border: "1px solid #232d3a" }}
      >
        <span
          className="flex items-center gap-1.5 rounded-full px-3 py-1.5 font-semibold"
          style={{ background: "#34c5e8", color: "#06303a" }}
        >
          <Wallet size={14} /> Finance
        </span>
        <span className="flex items-center gap-1.5 px-3 py-1.5" style={{ color: "#8b97a6" }}>
          <HeartPulse size={14} /> Health
        </span>
      </span>
      <span
        className="flex rounded-full p-0.5 text-[12px]"
        style={{ background: "#141a24", border: "1px solid #232d3a" }}
      >
        <span
          className="rounded-full px-3 py-1.5 font-semibold"
          style={{ background: "#0b0f17", color: "#e6edf3" }}
        >
          Mine
        </span>
        <span className="px-3 py-1.5" style={{ color: "#8b97a6" }}>
          Household
        </span>
      </span>
    </div>
  );
}

export function DesignLab() {
  const [tab, setTab] = useState<TabKey>("home");
  const [billsOpen, setBillsOpen] = useState(false);
  const [envOpen, setEnvOpen] = useState(false);
  const [owedOpen, setOwedOpen] = useState(false);
  return (
    <div
      className="mx-auto flex min-h-screen max-w-[440px] flex-col"
      style={{ background: "#0b0f17" }}
    >
      <TopBar />
      <div className="flex-1 overflow-y-auto">
        {tab === "home" ? (
          <PlanTab plan={LAB_PLAN} taps={{ onWeek: () => setTab("insights") }} />
        ) : tab === "insights" ? (
          LAB_SPENDING && <SpendingTab vm={LAB_SPENDING} />
        ) : tab === "activity" ? (
          <ActivityTab vm={MOCK_ACTIVITY} goal={LAB_PLAN ? { spent: LAB_PLAN.week.spent, target: LAB_PLAN.week.target, perDay: LAB_PLAN.week.perDay, paidToCards: LAB_PLAN.paidSinceStart } : undefined} />
        ) : (
          <ProfileTab
            vm={MOCK_PROFILE}
            plan={LAB_PLAN ? { weekly: 250, daily: 250 / 7, cushion: LAB_PLAN.cushion, order: ["Xinyan's card", "Gino's card"], jointShareGino: 0.55, plannedCheck: LAB_PLAN.plannedCheck, start: "Dec 2" } : undefined}
          />
        )}
      </div>
      <TabNav active={tab} onTab={setTab} />
      <BillsSheet
        open={billsOpen}
        onClose={() => setBillsOpen(false)}
        getMonth={(y, m) => monthCalendar(MOCK_RECURRING, [], LAB_NOW, y, m)}
        baseDate={LAB_NOW}
      />
      <CategorySheet vm={ENV} open={envOpen} onClose={() => setEnvOpen(false)} />
      <OwedSheet open={owedOpen} onClose={() => setOwedOpen(false)} owed={HOME.owedList} settled={HOME.owedSettled} onSettle={() => setOwedOpen(false)} onUnsettle={() => setOwedOpen(false)} />
    </div>
  );
}
