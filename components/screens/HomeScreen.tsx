"use client";

import { useFinance } from "@/context/FinanceContext";
import {
  daysBetweenDates,
  formatDualDatePill,
  formatShortDualDate,
  getEthiopianMonthLabel,
  toEthiopianDate,
} from "@/lib/ethiopian-calendar";
import { formatRelativeSync } from "@/lib/formatters";
import { getTransactionFees } from "@/lib/analytics";
import { PrivacyAmount } from "@/components/PrivacyAmount";
import { BankIcon } from "@/components/BankBadge";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  ChevronRight,
  Eye,
  EyeOff,
  Percent,
  Receipt,
} from "lucide-react";

export function HomeScreen() {
  const {
    accounts,
    transactions,
    loans,
    preferences,
    lang,
    t,
    now,
    toggleHideBalances,
    setActiveTab,
    setAccountFilterId,
    recordLoanPayment,
  } = useFinance();

  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);
  const ethNow = toEthiopianDate(now);
  const monthLabel = getEthiopianMonthLabel(ethNow.year, ethNow.month, lang, false);

  const monthTxs = transactions.filter((tx) => {
    if (tx.isOwnTransfer) return false;
    const e = toEthiopianDate(tx.timestamp);
    return e.year === ethNow.year && e.month === ethNow.month;
  });

  const monthNet =
    monthTxs.filter((x) => x.direction === "IN").reduce((s, x) => s + x.principalAmount, 0) -
    monthTxs.filter((x) => x.direction === "OUT").reduce((s, x) => s + x.principalAmount, 0);

  const thirtyAgo = new Date(now.getTime() - 30 * 86400000);
  const last30 = transactions.filter((tx) => new Date(tx.timestamp) >= thirtyAgo);
  const last30In = last30
    .filter((tx) => !tx.isOwnTransfer && tx.direction === "IN")
    .reduce((s, tx) => s + tx.principalAmount, 0);
  const last30Out = last30
    .filter((tx) => !tx.isOwnTransfer && tx.direction === "OUT")
    .reduce((s, tx) => s + tx.principalAmount, 0);
  const last30Fees = last30.reduce((s, tx) => s + getTransactionFees(tx), 0);
  const totalToRepay = loans.reduce((s, l) => s + l.remainingAmount, 0);

  const activeLoan = loans.find((l) => l.remainingAmount > 0);
  const loanDays = activeLoan ? daysBetweenDates(now, activeLoan.dueDate) : 0;

  return (
    <div className="space-y-4 pb-24">
      <section className="rounded-2xl bg-gradient-to-br from-[#1B6B46] via-[#207A50] to-[#26895B] p-5 text-white shadow-md">
        <div className="inline-flex items-center rounded-full bg-white/15 px-3 py-1 text-[11px] font-medium text-emerald-50">
          {formatDualDatePill(now, lang)}
        </div>

        <div className="mt-4 flex items-center justify-between">
          <span className="text-xs font-medium text-emerald-100/90 uppercase tracking-wide">
            {t.totalBalance}
          </span>
          <button
            type="button"
            onClick={toggleHideBalances}
            aria-label="Toggle privacy balance"
            className="w-8 h-8 rounded-full bg-white/15 flex items-center justify-center"
          >
            {preferences.hideBalances ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
          </button>
        </div>

        <div className="mt-1 text-3xl font-extrabold tracking-tight">
          <PrivacyAmount amount={totalBalance} />
        </div>

        <div className="mt-4 flex items-center justify-between text-xs">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 font-medium">
            <PrivacyAmount amount={monthNet} signed />
            <span className="text-emerald-100">{t.inMonth(monthLabel)}</span>
          </div>
          <span className="text-emerald-100 font-medium">{t.accountsCount(accounts.length)}</span>
        </div>
      </section>

      <section>
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-sm font-bold text-gray-900">{t.accounts}</h2>
          <button
            type="button"
            onClick={() => setActiveTab("accounts")}
            className="inline-flex items-center gap-0.5 text-xs font-semibold text-[#1B6B46]"
          >
            {t.seeAll}
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {accounts.length === 0 ? (
          <div className="rounded-2xl bg-white border border-dashed border-gray-200 p-4 text-xs text-gray-500">
            {t.emptyAccountsHint}
          </div>
        ) : (
          <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
            {accounts.map((acc) => (
              <button
                key={acc.id}
                type="button"
                onClick={() => {
                  setAccountFilterId(acc.id);
                  setActiveTab("transactions");
                }}
                className="min-w-[162px] rounded-2xl bg-white p-3.5 text-left border border-gray-100 shrink-0"
              >
                <div className="flex items-center justify-between gap-2">
                  <BankIcon bank={acc.bank} className="w-8 h-8" />
                  <span className="text-[10px] text-gray-400">{acc.accountMask.slice(-6)}</span>
                </div>
                <p className="mt-2.5 text-xs font-semibold text-gray-700 truncate">{acc.name}</p>
                <p className="mt-0.5 text-sm font-bold text-gray-900">
                  <PrivacyAmount amount={acc.balance} />
                </p>
                <p className="mt-1.5 text-[10px] text-gray-500">
                  {acc.syncSource === "SMS" ? t.fromSms : t.manualSync} ·{" "}
                  {formatRelativeSync(acc.lastSyncAt, now, lang)}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {activeLoan && (
        <section className="rounded-2xl bg-white p-4 border border-emerald-100 flex items-start gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#1B6B46] flex items-center justify-center shrink-0">
            <CalendarClock className="w-5 h-5" />
          </div>
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="text-sm font-bold text-gray-900">
                {activeLoan.provider} · {activeLoan.label}
              </h3>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#1B6B46]">
                {t.inDays(loanDays)}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-gray-500">
              {t.duePrefix} {formatShortDualDate(activeLoan.dueDate, lang)}
            </p>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-sm font-bold text-gray-900">
                <PrivacyAmount amount={activeLoan.remainingAmount} />
              </span>
              <button
                type="button"
                onClick={() =>
                  recordLoanPayment(activeLoan.id, Math.min(1000, activeLoan.remainingAmount))
                }
                className="text-xs font-semibold text-[#1B6B46] underline"
              >
                {lang === "am" ? "ክፍያ መዝግብ" : "Log payment"}
              </button>
            </div>
          </div>
        </section>
      )}

      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-2xl bg-[#ECFDF5] border border-emerald-100 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-emerald-900">{t.moneyIn}</span>
            <ArrowDownLeft className="w-4 h-4 text-emerald-700" />
          </div>
          <p className="mt-2.5 text-base font-extrabold text-emerald-950">
            <PrivacyAmount amount={last30In} />
          </p>
          <p className="mt-0.5 text-[11px] text-emerald-800/80">{t.last30Days}</p>
        </div>

        <div className="rounded-2xl bg-[#FFF4ED] border border-orange-100 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-orange-950">{t.moneyOut}</span>
            <ArrowUpRight className="w-4 h-4 text-orange-700" />
          </div>
          <p className="mt-2.5 text-base font-extrabold text-orange-950">
            <PrivacyAmount amount={last30Out} />
          </p>
          <p className="mt-0.5 text-[11px] text-orange-900/75">{t.last30Days}</p>
        </div>

        <div className="rounded-2xl bg-[#FDF2F8] border border-pink-100 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-pink-950">{t.feesAndVat}</span>
            <Percent className="w-4 h-4 text-pink-700" />
          </div>
          <p className="mt-2.5 text-base font-extrabold text-pink-950">
            <PrivacyAmount amount={last30Fees} />
          </p>
          <p className="mt-0.5 text-[11px] text-pink-900/75">{t.bankCharges}</p>
        </div>

        <div className="rounded-2xl bg-[#F5F3FF] border border-violet-100 p-4">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-violet-950">{t.toRepay}</span>
            <Receipt className="w-4 h-4 text-violet-700" />
          </div>
          <p className="mt-2.5 text-base font-extrabold text-violet-950">
            <PrivacyAmount amount={totalToRepay} />
          </p>
          <p className="mt-0.5 text-[11px] text-violet-900/75">{t.activeCredit}</p>
        </div>
      </section>
    </div>
  );
}
