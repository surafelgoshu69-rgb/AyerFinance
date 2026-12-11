"use client";

import { useFinance } from "@/context/FinanceContext";
import type { DrilldownKind } from "@/components/screens/AnalyticsScreen";
import { getTransactionFees } from "@/lib/analytics";
import { formatShortDualDate } from "@/lib/ethiopian-calendar";
import { formatEtb } from "@/lib/formatters";
import { X } from "lucide-react";

export function AnalyticsDrilldownModal({
  kind,
  onClose,
}: {
  kind: DrilldownKind | null;
  onClose: () => void;
}) {
  const { transactions, loans, lang, t, toggleOwnTransfer } = useFinance();
  if (!kind) return null;

  const feeTxs = transactions.filter((tx) => getTransactionFees(tx) > 0);
  const ownTxs = transactions.filter((tx) => tx.isOwnTransfer);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 max-h-[85dvh] overflow-y-auto space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">
            {kind === "fees" && t.feesAllTime}
            {kind === "loans" && t.loansToRepay}
            {kind === "ownTransfers" && t.ownAccountTransfers}
          </h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        {kind === "fees" &&
          (feeTxs.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">{t.emptyTxHint}</p>
          ) : (
            <div className="divide-y divide-gray-100">
              {feeTxs.map((tx) => (
                <div key={tx.id} className="py-2 flex justify-between text-xs">
                  <div>
                    <p className="font-semibold">{tx.counterparty}</p>
                    <p className="text-gray-400">{tx.bank} · {formatShortDualDate(tx.timestamp, lang)}</p>
                  </div>
                  <span className="font-bold text-rose-600">{formatEtb(getTransactionFees(tx))}</span>
                </div>
              ))}
            </div>
          ))}

        {kind === "loans" &&
          (loans.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">{t.emptyTxHint}</p>
          ) : (
            <div className="space-y-2">
              {loans.map((loan) => (
                <div key={loan.id} className="rounded-2xl bg-[#F5F3FF] p-3 text-xs space-y-1">
                  <div className="flex justify-between font-bold text-violet-950">
                    <span>{loan.provider} · {loan.label}</span>
                    <span>{formatEtb(loan.remainingAmount)}</span>
                  </div>
                  <p className="text-violet-700">{t.duePrefix}: {formatShortDualDate(loan.dueDate, lang)}</p>
                </div>
              ))}
            </div>
          ))}

        {kind === "ownTransfers" &&
          (ownTxs.length === 0 ? (
            <p className="text-xs text-gray-400 text-center py-4">{t.noTransactions}</p>
          ) : (
            <div className="space-y-2">
              {ownTxs.map((tx) => (
                <div key={tx.id} className="rounded-xl bg-[#F7F9F8] p-3 flex items-center justify-between text-xs">
                  <div>
                    <p className="font-semibold">{tx.counterparty}</p>
                    <p className="text-gray-400">{tx.bank} · {formatEtb(tx.principalAmount)}</p>
                  </div>
                  <button type="button" onClick={() => toggleOwnTransfer(tx.id)} className="text-violet-700 font-semibold underline">
                    Unmark
                  </button>
                </div>
              ))}
            </div>
          ))}
      </div>
    </div>
  );
}
