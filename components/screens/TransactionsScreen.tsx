"use client";

import { useMemo, useState } from "react";
import { useFinance } from "@/context/FinanceContext";
import { getTransactionFees } from "@/lib/analytics";
import { formatDualDatePill } from "@/lib/ethiopian-calendar";
import { formatEtb, formatTime } from "@/lib/formatters";
import { CATEGORY_LABELS } from "@/lib/i18n/translations";
import { PrivacyAmount } from "@/components/PrivacyAmount";
import { BankPill } from "@/components/BankBadge";
import { ArrowLeftRight, ExternalLink, Search, X } from "lucide-react";

type TxFilter = "all" | "in" | "out" | "own";

export function TransactionsScreen() {
  const { transactions, accounts, accountFilterId, setAccountFilterId, toggleOwnTransfer, lang, t } =
    useFinance();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<TxFilter>("all");

  const activeAcc = accounts.find((a) => a.id === accountFilterId);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return transactions.filter((tx) => {
      if (accountFilterId && tx.accountId !== accountFilterId) return false;
      if (filter === "in" && (tx.direction !== "IN" || tx.isOwnTransfer)) return false;
      if (filter === "out" && (tx.direction !== "OUT" || tx.isOwnTransfer)) return false;
      if (filter === "own" && !tx.isOwnTransfer) return false;
      if (!q) return true;
      return (
        tx.counterparty.toLowerCase().includes(q) ||
        tx.bank.toLowerCase().includes(q) ||
        tx.refNo.toLowerCase().includes(q)
      );
    });
  }, [transactions, accountFilterId, filter, query]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    for (const tx of filtered) {
      const d = new Date(tx.timestamp);
      const k = `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
      const list = map.get(k) ?? [];
      list.push(tx);
      map.set(k, list);
    }
    return Array.from(map.entries());
  }, [filtered]);

  return (
    <div className="space-y-3 pb-24">
      <div className="relative">
        <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.searchTransactions}
          className="w-full rounded-2xl bg-white border border-gray-200 pl-10 pr-9 py-2.5 text-sm focus:outline-none focus:border-[#1B6B46]"
        />
        {query && (
          <button type="button" onClick={() => setQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400">
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5">
        {activeAcc && (
          <button
            type="button"
            onClick={() => setAccountFilterId(null)}
            className="inline-flex items-center gap-1 rounded-full bg-emerald-100 text-[#1B6B46] px-3 py-1 text-xs font-semibold shrink-0"
          >
            {activeAcc.name} <X className="w-3 h-3" />
          </button>
        )}
        {(
          [
            { id: "all", label: t.filterAll },
            { id: "in", label: t.filterIn },
            { id: "out", label: t.filterOut },
            { id: "own", label: t.filterOwn },
          ] as const
        ).map((pill) => (
          <button
            key={pill.id}
            type="button"
            onClick={() => setFilter(pill.id)}
            className={`px-3.5 py-1 rounded-full text-xs font-semibold whitespace-nowrap ${
              filter === pill.id ? "bg-[#1B6B46] text-white" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            {pill.label}
          </button>
        ))}
      </div>

      {grouped.length === 0 ? (
        <div className="rounded-2xl bg-white p-8 text-center text-sm text-gray-500 border border-gray-100">
          {t.noTransactions}
        </div>
      ) : (
        <div className="space-y-4">
          {grouped.map(([k, txs]) => (
            <div key={k} className="space-y-2">
              <p className="text-[11px] font-semibold text-gray-500 px-1">
                {formatDualDatePill(txs[0].timestamp, lang)}
              </p>
              <div className="rounded-2xl bg-white border border-gray-100 divide-y divide-gray-100 overflow-hidden">
                {txs.map((tx) => {
                  const fee = getTransactionFees(tx);
                  return (
                    <div key={tx.id} className="p-3.5 space-y-2">
                      <div className="flex items-start justify-between gap-2.5">
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">{tx.counterparty}</p>
                          <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                            <BankPill bank={tx.bank} />
                            <span className="text-[11px] text-gray-400">
                              {formatTime(tx.timestamp)} · {CATEGORY_LABELS[tx.category][lang]}
                            </span>
                          </div>
                        </div>
                        <div className="text-right shrink-0">
                          <p
                            className={`text-sm font-bold ${
                              tx.isOwnTransfer
                                ? "text-violet-700"
                                : tx.direction === "IN"
                                ? "text-[#1B6B46]"
                                : "text-gray-900"
                            }`}
                          >
                            <PrivacyAmount
                              amount={tx.direction === "IN" ? tx.principalAmount : -tx.principalAmount}
                              signed={tx.direction === "IN"}
                            />
                          </p>
                          {fee > 0 && (
                            <p className="text-[10px] text-rose-600 mt-0.5">
                              Fee {formatEtb(tx.serviceCharge)}
                              {tx.vat > 0 ? ` · VAT ${formatEtb(tx.vat)}` : ""}
                              {tx.disasterRecoveryLevy > 0 ? ` · Levy ${formatEtb(tx.disasterRecoveryLevy)}` : ""}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center justify-between pt-1 text-[11px] text-gray-400">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono truncate max-w-[155px]">Ref: {tx.refNo}</span>
                          {tx.receiptUrl && (
                            <a href={tx.receiptUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-0.5 text-[#1B6B46] font-medium hover:underline">
                              {t.receiptLink} <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => toggleOwnTransfer(tx.id)}
                          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-medium ${
                            tx.isOwnTransfer ? "bg-violet-100 text-violet-800" : "bg-gray-100 text-gray-500"
                          }`}
                        >
                          <ArrowLeftRight className="w-3 h-3" />
                          {t.markOwnTransfer}
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
