import {
  ETHIOPIAN_MONTHS,
  getEthiopianMonthLabel,
  stepEthiopianMonth,
  toEthiopianDate,
} from "@/lib/ethiopian-calendar";
import type { CategoryId, Language, LoanRecord, TransactionRecord } from "@/lib/types";

export type AnalyticsRange = "current" | "previous" | "3m" | "6m" | "year";

export const CATEGORY_COLORS: Record<CategoryId, string> = {
  People: "#1B6B46",
  Other: "#64748B",
  "Food & drink": "#F59E0B",
  "Cash withdrawal": "#0EA5E9",
  Transfer: "#8B5CF6",
  Shopping: "#EC4899",
  "Airtime & data": "#14B8A6",
  Utilities: "#3B82F6",
};

export function getTransactionFees(tx: TransactionRecord): number {
  return Number((tx.serviceCharge + tx.vat + tx.disasterRecoveryLevy).toFixed(2));
}

export function computeRangeMetrics(
  transactions: TransactionRecord[],
  loans: LoanRecord[],
  range: AnalyticsRange,
  now: Date,
  lang: Language
) {
  const ethNow = toEthiopianDate(now);
  const curY = ethNow.year;
  const curM = ethNow.month === 13 ? 12 : ethNow.month;

  let targetBuckets: Array<{ year: number; month: number }> = [];
  let prevBuckets: Array<{ year: number; month: number }> = [];
  let periodLabel = "";
  let daysCount = 30;

  if (range === "current") {
    targetBuckets = [{ year: curY, month: curM }];
    prevBuckets = [stepEthiopianMonth(curY, curM, -1)];
    periodLabel = getEthiopianMonthLabel(curY, curM, lang, true);
    daysCount = ethNow.day;
  } else if (range === "previous") {
    const prev = stepEthiopianMonth(curY, curM, -1);
    targetBuckets = [prev];
    prevBuckets = [stepEthiopianMonth(prev.year, prev.month, -1)];
    periodLabel = getEthiopianMonthLabel(prev.year, prev.month, lang, true);
  } else if (range === "3m") {
    targetBuckets = [-2, -1, 0].map((d) => stepEthiopianMonth(curY, curM, d));
    prevBuckets = [-5, -4, -3].map((d) => stepEthiopianMonth(curY, curM, d));
    periodLabel = lang === "am" ? "3 ወራት" : "3 months";
    daysCount = 90;
  } else if (range === "6m") {
    targetBuckets = [-5, -4, -3, -2, -1, 0].map((d) => stepEthiopianMonth(curY, curM, d));
    prevBuckets = [-11, -10, -9, -8, -7, -6].map((d) => stepEthiopianMonth(curY, curM, d));
    periodLabel = lang === "am" ? "6 ወራት" : "6 months";
    daysCount = 180;
  } else {
    targetBuckets = Array.from({ length: curM }, (_, i) => ({ year: curY, month: i + 1 }));
    prevBuckets = Array.from({ length: curM }, (_, i) => ({ year: curY - 1, month: i + 1 }));
    periodLabel = `${curY} ${lang === "am" ? "ዓ.ም" : "E.C."}`;
    daysCount = Math.max(1, (curM - 1) * 30 + ethNow.day);
  }

  const inBuckets = (tx: TransactionRecord, buckets: Array<{ year: number; month: number }>) => {
    const e = toEthiopianDate(tx.timestamp);
    const m = e.month === 13 ? 12 : e.month;
    return buckets.some((b) => b.year === e.year && b.month === m);
  };

  const activeTxs = transactions.filter((tx) => inBuckets(tx, targetBuckets));
  const prevTxs = transactions.filter((tx) => inBuckets(tx, prevBuckets));
  const realActive = activeTxs.filter((tx) => !tx.isOwnTransfer);
  const realPrev = prevTxs.filter((tx) => !tx.isOwnTransfer);

  const sumDir = (list: TransactionRecord[], dir: "IN" | "OUT") =>
    list.filter((t) => t.direction === dir).reduce((s, t) => s + t.principalAmount, 0);

  const moneyIn = sumDir(realActive, "IN");
  const moneyOut = sumDir(realActive, "OUT");
  const net = moneyIn - moneyOut;
  const prevIn = sumDir(realPrev, "IN");
  const prevOut = sumDir(realPrev, "OUT");

  const feesAndVat = activeTxs.reduce((s, t) => s + getTransactionFees(t), 0);
  const savedPct = moneyIn > 0 ? Math.round((Math.abs(net) / moneyIn) * 100) : 0;

  const spendCategories: CategoryId[] = [
    "People",
    "Other",
    "Food & drink",
    "Cash withdrawal",
    "Transfer",
    "Shopping",
    "Airtime & data",
  ];
  const spendTotals = new Map<CategoryId, number>();
  realActive
    .filter((t) => t.direction === "OUT")
    .forEach((t) => spendTotals.set(t.category, (spendTotals.get(t.category) ?? 0) + t.principalAmount));

  const spendBreakdown = spendCategories
    .map((category) => {
      const amount = spendTotals.get(category) ?? 0;
      return {
        category,
        amount,
        pct: moneyOut > 0 ? (amount / moneyOut) * 100 : 0,
        color: CATEGORY_COLORS[category],
      };
    })
    .filter((i) => i.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const incomeTotals = new Map<CategoryId, number>();
  realActive
    .filter((t) => t.direction === "IN")
    .forEach((t) => {
      const c: CategoryId = t.category === "People" || t.category === "Utilities" ? t.category : "Other";
      incomeTotals.set(c, (incomeTotals.get(c) ?? 0) + t.principalAmount);
    });

  const incomeBreakdown = (["People", "Utilities", "Other"] as CategoryId[])
    .map((category) => {
      const amount = incomeTotals.get(category) ?? 0;
      return { category, amount, pct: moneyIn > 0 ? (amount / moneyIn) * 100 : 0 };
    })
    .filter((i) => i.amount > 0)
    .sort((a, b) => b.amount - a.amount);

  const monthlySeries = [-5, -4, -3, -2, -1, 0].map((d) => {
    const { year, month } = stepEthiopianMonth(curY, curM, d);
    const mTxs = transactions.filter((tx) => {
      if (tx.isOwnTransfer) return false;
      const e = toEthiopianDate(tx.timestamp);
      return e.year === year && (e.month === 13 ? 12 : e.month) === month;
    });
    const mIn = sumDir(mTxs, "IN");
    const mOut = sumDir(mTxs, "OUT");
    return {
      year,
      month,
      label: ETHIOPIAN_MONTHS[month - 1][lang],
      moneyIn: mIn,
      moneyOut: mOut,
      net: mIn - mOut,
    };
  });

  const bestMonth = monthlySeries.reduce(
    (best, cur) => (cur.net > best.net ? cur : best),
    monthlySeries[0]
  );

  return {
    periodLabel,
    moneyIn,
    moneyOut,
    net,
    isOverspent: net < 0,
    savedPct,
    inDeltaPct: prevIn > 0 ? Math.round(((moneyIn - prevIn) / prevIn) * 100) : 0,
    outDeltaPct: prevOut > 0 ? Math.round(((moneyOut - prevOut) / prevOut) * 100) : 0,
    perDaySpend: moneyOut / Math.max(1, daysCount),
    feesAndVat,
    feePctOfOut: moneyOut > 0 ? ((feesAndVat / moneyOut) * 100).toFixed(2) : "0.00",
    totalRecords: activeTxs.length,
    outCount: realActive.filter((t) => t.direction === "OUT").length,
    inCount: realActive.filter((t) => t.direction === "IN").length,
    totalBorrowedRepaid: loans.reduce((s, l) => s + l.repaidAmount, 0),
    totalBorrowedOwe: loans.reduce((s, l) => s + l.remainingAmount, 0),
    spendBreakdown,
    incomeBreakdown,
    monthlySeries,
    bestMonthLabel: bestMonth?.label ?? "",
    biggestExpenses: realActive
      .filter((t) => t.direction === "OUT")
      .sort((a, b) => b.principalAmount - a.principalAmount)
      .slice(0, 5),
  };
}
