// Formatting for the debt-free plan's screens: money, dates and people, in either language.
import { getLang, t } from "../../lib/i18n";

export const money = (n: number) =>
  "$" + Math.round(n).toLocaleString("en-US", { maximumFractionDigits: 0 });

export const money2 = (n: number) =>
  "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

const toDate = (iso: string) => {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
};

/** "Dec 11" / "12月11日". */
export function day(iso: string): string {
  const d = toDate(iso);
  if (getLang() === "zh") return `${d.getMonth() + 1}月${d.getDate()}日`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

/** "Fri Dec 11" / "12月11日 周五". */
export function weekday(iso: string): string {
  const d = toDate(iso);
  if (getLang() === "zh") return `${d.getMonth() + 1}月${d.getDate()}日 ${"周日 周一 周二 周三 周四 周五 周六".split(" ")[d.getDay()]}`;
  return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" });
}

/** "Dec 2 – 5" style range for a week. */
export function range(from: string, to: string): string {
  return `${day(from)} – ${day(to)}`;
}

/** "Xinyan's card" → the translated label. Labels come from cardLabel() in debtPlan. */
export function cardName(label: string): string {
  const m = label.match(/^(Gino|Xinyan|Joint)(?:'s)? card$/);
  if (!m) return t(label);
  return m[1] === "Joint" ? t("Joint card") : t("{name}'s card", { name: t(m[1]) });
}

export const personName = (p: string) => t(p);
