"use client";

import { useFinance, type AppTab } from "@/context/FinanceContext";
import { ArrowLeftRight, BarChart3, Home, Plus, Wallet } from "lucide-react";

export function BottomNav({ onOpenAdd }: { onOpenAdd: () => void }) {
  const { activeTab, setActiveTab, setAccountFilterId, t } = useFinance();

  const navTo = (tab: AppTab) => {
    if (tab !== "transactions") setAccountFilterId(null);
    setActiveTab(tab);
  };

  const cls = (tab: AppTab) =>
    `flex flex-col items-center justify-center gap-0.5 py-1.5 px-2 text-[11px] font-medium ${
      activeTab === tab ? "text-[#1B6B46] font-semibold" : "text-gray-500"
    }`;

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-30 flex justify-center pointer-events-none">
      <div className="w-full max-w-md bg-white/95 backdrop-blur-md border-t border-gray-200/80 px-3 pb-2 pt-1 pointer-events-auto shadow-[0_-4px_20px_rgba(0,0,0,0.04)]">
        <div className="grid grid-cols-5 items-center">
          <button type="button" onClick={() => navTo("home")} className={cls("home")}>
            <Home className="w-5 h-5" />
            <span>{t.navHome}</span>
          </button>
          <button type="button" onClick={() => navTo("transactions")} className={cls("transactions")}>
            <ArrowLeftRight className="w-5 h-5" />
            <span>{t.navTransactions}</span>
          </button>
          <div className="flex items-center justify-center -mt-7">
            <button
              type="button"
              onClick={onOpenAdd}
              aria-label="Add entry"
              className="w-13 h-13 rounded-full bg-gradient-to-br from-[#1B6B46] to-[#26895B] text-white shadow-lg shadow-emerald-900/25 flex items-center justify-center ring-4 ring-[#F7F9F8]"
            >
              <Plus className="w-6 h-6 stroke-[2.5]" />
            </button>
          </div>
          <button type="button" onClick={() => navTo("analytics")} className={cls("analytics")}>
            <BarChart3 className="w-5 h-5" />
            <span>{t.navAnalytics}</span>
          </button>
          <button type="button" onClick={() => navTo("accounts")} className={cls("accounts")}>
            <Wallet className="w-5 h-5" />
            <span>{t.navAccounts}</span>
          </button>
        </div>
      </div>
    </nav>
  );
}
