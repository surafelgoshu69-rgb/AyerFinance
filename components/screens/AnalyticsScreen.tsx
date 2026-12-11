"use client";

import { useState } from "react";
import { useFinance } from "@/context/FinanceContext";
import { computeRangeMetrics, getTransactionFees, type AnalyticsRange } from "@/lib/analytics";
import { getEthiopianMonthLabel, stepEthiopianMonth, toEthiopianDate } from "@/lib/ethiopian-calendar";
import { CATEGORY_LABELS } from "@/lib/i18n/translations";
import { formatEtb, formatTime } from "@/lib/formatters";
import { PrivacyAmount } from "@/components/PrivacyAmount";
import { MonthlyBarChart } from "@/components/charts/MonthlyBarChart";
import { CategoryDonutChart } from "@/components/charts/CategoryDonutChart";
import { ChevronRight } from "lucide-react";

export type DrilldownKind = "fees" | "loans" | "ownTransfers";

export function AnalyticsScreen({ onOpenDrilldown }: { onOpenDrilldown: (k: DrilldownKind) => void }) {
  const { transactions, loans, preferences, lang, t, now } = useFinance();
  const [range, setRange] = useState<AnalyticsRange>("current");

  const ethNow = toEthiopianDate(now);
  const prevEth = stepEthiopianMonth(ethNow.year, ethNow.month, -1);

  const pills: Array<{ id: AnalyticsRange; label: string }> = [
    { id: "current", label: getEthiopianMonthLabel(ethNow.year, ethNow.month, lang) },
    { id: "previous", label: getEthiopianMonthLabel(prevEth.year, prevEth.month, lang) },
    { id: "3m", label: t.filter3Months },
    { id: "6m", label: t.filter6Months },
    { id: "year", label: t.filterThisYear },
  ];

  const m = computeRangeMetrics(transactions, loans, range, now, lang);

  return (
    <div className="space-y-4 pb-24">
      <div className="flex gap-2 overflow-x-auto no-scrollbar py-1">
        {pills.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => setRange(p.id)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap ${
              range === p.id
                ? "bg-[#1B6B46] text-white"
                : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      <section className="rounded-2xl bg-gradient-to-br from-[#1B6B46] via-[#207A50] to-[#26895B] p-5 text-white shadow-md">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-emerald-100">
            {t.netPrefix} · {m.periodLabel}
          </span>
          <span
            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
              m.isOverspent ? "bg-amber-400/25 text-amber-100" : "bg-white/20 text-white"
            }`}
          >
            {m.isOverspent ? t.overspent(m.savedPct) : t.saved(m.savedPct)}
          </span>
        </div>

        <div className="mt-2 text-3xl font-extrabold">
          <PrivacyAmount amount={m.net} signed />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3 pt-3 border-t border-white/15">
          <div>
            <p className="text-[11px] text-emerald-100/90">{t.moneyIn}</p>
            <p className="text-sm font-bold mt-0.5"><PrivacyAmount amount={m.moneyIn} /></p>
            <p className="text-[10px] text-emerald-100">
              {m.inDeltaPct >= 0 ? `+${m.inDeltaPct}%` : `${m.inDeltaPct}%`} {t.vsBefore}
            </p>
          </div>
          <div>
            <p className="text-[11px] text-emerald-100/90">{t.moneyOut}</p>
            <p className="text-sm font-bold mt-0.5"><PrivacyAmount amount={m.moneyOut} /></p>
            <p className="text-[10px] text-emerald-100">
              {m.outDeltaPct >= 0 ? `+${m.outDeltaPct}%` : `${m.outDeltaPct}%`} {t.vsBefore}
            </p>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-white p-3.5 border border-gray-100">
          <p className="text-xs text-gray-500">{t.perDay}</p>
          <p className="mt-1 text-base font-extrabold"><PrivacyAmount amount={m.perDaySpend} /></p>
          <p className="text-[11px] text-gray-400">{t.avgSpending}</p>
        </div>
        <div className="rounded-2xl bg-white p-3.5 border border-gray-100">
          <p className="text-xs text-gray-500">{t.feesAndVat}</p>
          <p className="mt-1 text-base font-extrabold"><PrivacyAmount amount={m.feesAndVat} /></p>
          <p className="text-[11px] text-gray-400">{t.ofMoneyOut(m.feePctOfOut)}</p>
        </div>
        <div className="rounded-2xl bg-white p-3.5 border border-gray-100">
          <p className="text-xs text-gray-500">{t.records}</p>
          <p className="mt-1 text-base font-extrabold">{m.totalRecords}</p>
          <p className="text-[11px] text-gray-400">{t.paymentsReceived(m.outCount, m.inCount)}</p>
        </div>
        <div className="rounded-2xl bg-white p-3.5 border border-gray-100">
          <p className="text-xs text-gray-500">{t.borrowed}</p>
          <p className="mt-1 text-base font-extrabold"><PrivacyAmount amount={m.totalBorrowedOwe} /></p>
          <p className="text-[11px] text-gray-400">
            {t.repaidOwe(
              preferences.hideBalances ? "••••" : formatEtb(m.totalBorrowedRepaid, { showDecimals: false }),
              preferences.hideBalances ? "••••" : formatEtb(m.totalBorrowedOwe, { showDecimals: false })
            )}
          </p>
        </div>
      </section>

      <section className="rounded-2xl bg-white p-4 border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-gray-900">{t.monthByMonth}</h3>
          <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1B6B46]">
            {t.bestMonth(m.bestMonthLabel)}
          </span>
        </div>
        <MonthlyBarChart
          data={m.monthlySeries}
          hideBalances={preferences.hideBalances}
          inLabel={t.inLabel}
          outLabel={t.outLabel}
        />
      </section>

      <section className="rounded-2xl bg-white p-4 border border-gray-100">
        <h3 className="text-sm font-bold text-gray-900 mb-3">{t.whereMoneyGoes}</h3>
        {m.spendBreakdown.length === 0 ? (
          <p className="text-xs text-gray-400 py-4 text-center">{t.emptyTxHint}</p>
        ) : (
          <div className="flex flex-col items-center gap-4">
            <CategoryDonutChart
              items={m.spendBreakdown}
              totalSpent={m.moneyOut}
              spentLabel={t.spent}
              hideBalances={preferences.hideBalances}
            />
            <div className="w-full space-y-2.5">
              {m.spendBreakdown.map((item) => (
                <div key={item.category} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="flex items-center gap-1.5 font-medium text-gray-700">
                      <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                      {CATEGORY_LABELS[item.category][lang]}
                    </span>
                    <span className="font-semibold text-gray-900">
                      {preferences.hideBalances ? "••••" : formatEtb(item.amount, { showDecimals: false })}{" "}
                      <span className="text-gray-400 font-normal">({Math.round(item.pct)}%)</span>
                    </span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${Math.min(100, item.pct)}%`, backgroundColor: item.color }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-white p-4 border border-gray-100">
        <div className="flex items-center justify-between mb-3">
          <h3 className="text-sm font-bold text-gray-900">{t.whereMoneyComesFrom}</h3>
          <span className="text-[11px] font-semibold text-violet-700 bg-violet-50 px-2 py-0.5 rounded-full">
            {t.plusLoans(
              preferences.hideBalances ? "••••" : formatEtb(m.totalBorrowedOwe, { showDecimals: false })
            )}
          </span>
        </div>
        {m.incomeBreakdown.length === 0 ? (
          <p className="text-xs text-gray-400 py-3 text-center">{t.emptyTxHint}</p>
        ) : (
          <div className="space-y-3">
            {m.incomeBreakdown.map((item) => (
              <div key={item.category} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-medium text-gray-700">{CATEGORY_LABELS[item.category][lang]}</span>
                  <span className="font-semibold">
                    <PrivacyAmount amount={item.amount} showDecimals={false} />{" "}
                    <span className="text-gray-400 font-normal">({Math.round(item.pct)}%)</span>
                  </span>
                </div>
                <div className="h-2 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div className="h-full rounded-full bg-[#26895B]" style={{ width: `${Math.min(100, item.pct)}%` }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-white p-4 border border-gray-100">
        <h3 className="text-sm font-bold text-gray-900 mb-3">{t.biggestExpenses}</h3>
        {m.biggestExpenses.length === 0 ? (
          <p className="text-xs text-gray-400 py-3 text-center">{t.emptyTxHint}</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {m.biggestExpenses.map((tx) => {
              const fee = getTransactionFees(tx);
              return (
                <div key={tx.id} className="py-2.5 first:pt-0 last:pb-0 flex justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-gray-900 truncate">
                      {tx.category === "People" ? `${t.moneySent} · ${tx.counterparty}` : tx.counterparty}
                    </p>
                    <p className="text-[11px] text-gray-500">{tx.bank} · {formatTime(tx.timestamp)}</p>
                    {fee > 0 && (
                      <p className="text-[11px] text-rose-600">
                        Fee {formatEtb(tx.serviceCharge)}
                        {tx.vat > 0 ? ` · VAT ${formatEtb(tx.vat)}` : ""}
                        {tx.disasterRecoveryLevy > 0 ? ` · Levy ${formatEtb(tx.disasterRecoveryLevy)}` : ""}
                      </p>
                    )}
                  </div>
                  <span className="text-sm font-bold text-rose-600 shrink-0">
                    <PrivacyAmount amount={-tx.principalAmount} />
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-2xl bg-white border border-gray-100 overflow-hidden">
        <div className="px-4 py-2.5 border-b border-gray-100 text-xs font-bold uppercase text-gray-400">
          {t.moreSection}
        </div>
        <button type="button" onClick={() => onOpenDrilldown("fees")} className="w-full px-4 py-3 flex justify-between border-b border-gray-100 text-sm font-medium">
          <span>{t.feesAllTime}</span><ChevronRight className="w-4 h-4 text-gray-400" />
        </button>
        <button type="button" onClick={() => onOpenDrilldown("loans")} className="w-full px-4 py-3 flex justify-between border-b border-gray-100 text-sm font-medium">
          <span>{t.loansToRepay}</span><ChevronRight className="w-4 h-4 text-gray-400" />
        </button>
        <button type="button" onClick={() => onOpenDrilldown("ownTransfers")} className="w-full px-4 py-3 flex justify-between text-left text-sm font-medium">
          <div>
            <p>{t.ownAccountTransfers}</p>
            <p className="text-[11px] text-gray-400">{t.excludedFromSpend}</p>
          </div>
          <ChevronRight className="w-4 h-4 text-gray-400" />
        </button>
      </section>
    </div>
  );
}
