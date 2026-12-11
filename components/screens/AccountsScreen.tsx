"use client";

import { useFinance } from "@/context/FinanceContext";
import { getTransactionFees } from "@/lib/analytics";
import { formatRelativeSync } from "@/lib/formatters";
import { PrivacyAmount } from "@/components/PrivacyAmount";
import { BankIcon } from "@/components/BankBadge";
import { Plus } from "lucide-react";

export function AccountsScreen({ onOpenAddAccount }: { onOpenAddAccount: () => void }) {
  const { accounts, transactions, loans, lang, t, now, setAccountFilterId, setActiveTab } =
    useFinance();

  const total = accounts.reduce((s, a) => s + Math.max(0, a.balance), 0);
  const smsCount = accounts.filter((a) => a.syncSource === "SMS").length;

  return (
    <div className="space-y-4 pb-24">
      <section className="rounded-2xl bg-white p-5 border border-gray-100">
        <div className="flex items-start justify-between">
          <div>
            <span className="text-xs text-gray-500">{t.allAccounts}</span>
            <p className="mt-1 text-2xl font-extrabold text-gray-900"><PrivacyAmount amount={total} /></p>
            <p className="mt-1 text-xs text-gray-500">{t.withRealSms(smsCount, accounts.length)}</p>
          </div>
          <button
            type="button"
            onClick={onOpenAddAccount}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-[#1B6B46]"
          >
            <Plus className="w-3.5 h-3.5" />
            {t.addAccount}
          </button>
        </div>

        <div className="mt-4 h-3 w-full rounded-full bg-gray-100 overflow-hidden flex gap-0.5">
          {accounts.map((acc) => {
            const share = total > 0 ? (Math.max(0, acc.balance) / total) * 100 : 0;
            return share > 0 ? (
              <div key={acc.id} style={{ width: `${share}%`, backgroundColor: acc.color }} className="h-full" />
            ) : null;
          })}
        </div>
      </section>

      {accounts.length === 0 ? (
        <div className="rounded-2xl bg-white border border-dashed border-gray-200 p-6 text-center text-xs text-gray-500">
          {t.emptyAccountsHint}
        </div>
      ) : (
        <section className="space-y-3">
          {accounts.map((acc) => {
            const accTxs = transactions.filter((tx) => tx.accountId === acc.id);
            const tIn = accTxs.filter((x) => x.direction === "IN").reduce((s, x) => s + x.principalAmount, 0);
            const tOut = accTxs.filter((x) => x.direction === "OUT").reduce((s, x) => s + x.principalAmount, 0);
            const tFees = accTxs.reduce((s, x) => s + getTransactionFees(x), 0);
            const owed = loans.filter((l) => l.accountId === acc.id).reduce((s, l) => s + l.remainingAmount, 0);
            const pct = total > 0 ? ((Math.max(0, acc.balance) / total) * 100).toFixed(1) : "0.0";

            return (
              <div
                key={acc.id}
                onClick={() => {
                  setAccountFilterId(acc.id);
                  setActiveTab("transactions");
                }}
                className="rounded-2xl bg-white p-4 border border-gray-100 cursor-pointer"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <BankIcon bank={acc.bank} className="w-10 h-10" />
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-gray-900 truncate">{acc.name}</p>
                      <p className="text-[11px] text-gray-500">
                        {acc.accountMask} · {acc.syncSource === "SMS" ? t.fromSms : t.manualSync}{" "}
                        {formatRelativeSync(acc.lastSyncAt, now, lang)}
                      </p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="text-base font-extrabold"><PrivacyAmount amount={acc.balance} /></p>
                    <p className="text-[11px] text-gray-400">{t.ofTotal(pct)}</p>
                  </div>
                </div>

                <div className="mt-3 h-1.5 w-full rounded-full bg-gray-100 overflow-hidden">
                  <div className="h-full rounded-full" style={{ width: `${Math.min(100, Number(pct))}%`, backgroundColor: acc.color }} />
                </div>

                <div className="mt-3 grid grid-cols-4 gap-1.5">
                  <div className="rounded-xl bg-[#ECFDF5] px-2 py-1.5 text-center">
                    <p className="text-[10px] text-emerald-800">{t.inMini}</p>
                    <p className="text-[11px] font-bold text-emerald-950 truncate">
                      <PrivacyAmount amount={tIn} showDecimals={false} compact />
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FFF4ED] px-2 py-1.5 text-center">
                    <p className="text-[10px] text-orange-800">{t.outMini}</p>
                    <p className="text-[11px] font-bold text-orange-950 truncate">
                      <PrivacyAmount amount={tOut} showDecimals={false} compact />
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#FDF2F8] px-2 py-1.5 text-center">
                    <p className="text-[10px] text-pink-800">{t.feesMini}</p>
                    <p className="text-[11px] font-bold text-pink-950 truncate">
                      <PrivacyAmount amount={tFees} showDecimals={false} />
                    </p>
                  </div>
                  <div className="rounded-xl bg-[#F5F3FF] px-2 py-1.5 text-center">
                    <p className="text-[10px] text-violet-800">{t.owedMini}</p>
                    <p className="text-[11px] font-bold text-violet-950 truncate">
                      <PrivacyAmount amount={owed} showDecimals={false} compact />
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </div>
  );
}
