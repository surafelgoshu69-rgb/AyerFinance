"use client";

import { useFinance } from "@/context/FinanceContext";
import { daysBetweenDates, formatShortDualDate } from "@/lib/ethiopian-calendar";
import { formatEtb } from "@/lib/formatters";
import { BellRing, X } from "lucide-react";

export function NotificationsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { loans, transactions, lang, t, now } = useFinance();
  if (!open) return null;

  const latestSms = transactions.filter((tx) => tx.source === "SMS").slice(0, 4);

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 space-y-3 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold">{t.notificationsTitle}</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        {loans.filter((l) => l.remainingAmount > 0).map((loan) => (
          <div key={loan.id} className="rounded-2xl bg-emerald-50 border border-emerald-200 p-3 flex gap-2.5">
            <BellRing className="w-4 h-4 text-[#1B6B46] mt-0.5 shrink-0" />
            <div className="text-xs">
              <p className="font-bold text-emerald-950">
                {loan.provider} · {t.inDays(daysBetweenDates(now, loan.dueDate))}
              </p>
              <p className="text-emerald-800">
                {formatEtb(loan.remainingAmount)} {t.duePrefix} {formatShortDualDate(loan.dueDate, lang)}
              </p>
            </div>
          </div>
        ))}

        {latestSms.length === 0 ? (
          <p className="text-xs text-gray-400 py-4 text-center">{t.emptyTxHint}</p>
        ) : (
          <div className="divide-y divide-gray-100">
            {latestSms.map((tx) => (
              <div key={tx.id} className="py-2.5 text-xs flex justify-between gap-2">
                <div>
                  <p className="font-semibold text-gray-800">{tx.bank} SMS · {tx.counterparty}</p>
                  <p className="text-gray-400">Ref {tx.refNo}</p>
                </div>
                <span className="font-bold">{formatEtb(tx.principalAmount)}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
