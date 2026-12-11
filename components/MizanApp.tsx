"use client";

import { useState } from "react";
import { FinanceProvider, useFinance } from "@/context/FinanceContext";
import { Header } from "@/components/Header";
import { BottomNav } from "@/components/BottomNav";
import { HomeScreen } from "@/components/screens/HomeScreen";
import { TransactionsScreen } from "@/components/screens/TransactionsScreen";
import { AnalyticsScreen, type DrilldownKind } from "@/components/screens/AnalyticsScreen";
import { AccountsScreen } from "@/components/screens/AccountsScreen";
import { AddEntryModal } from "@/components/modals/AddEntryModal";
import { AccountModal } from "@/components/modals/AccountModal";
import { SettingsModal } from "@/components/modals/SettingsModal";
import { NotificationsModal } from "@/components/modals/NotificationsModal";
import { AnalyticsDrilldownModal } from "@/components/modals/AnalyticsDrilldownModal";

function MizanShell() {
  const { activeTab, loans, urlToast, clearUrlToast } = useFinance();
  const [addOpen, setAddOpen] = useState(false);
  const [addAccountOpen, setAddAccountOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [drilldown, setDrilldown] = useState<DrilldownKind | null>(null);

  const unreadAlerts = loans.filter((l) => l.remainingAmount > 0).length;

  return (
    <div className="min-h-dvh bg-[#ECEFED] flex justify-center">
      <div className="w-full max-w-md min-h-dvh bg-[#F7F9F8] flex flex-col relative shadow-sm">
        <Header
          onOpenNotifications={() => setNotificationsOpen(true)}
          onOpenSettings={() => setSettingsOpen(true)}
          unreadCount={unreadAlerts}
        />

        {urlToast && (
          <div className="mx-4 mt-3 rounded-xl bg-emerald-900 text-white px-3.5 py-2 text-xs flex items-center justify-between">
            <span>{urlToast}</span>
            <button type="button" onClick={clearUrlToast} className="font-bold ml-3">
              ✕
            </button>
          </div>
        )}

        <main className="flex-1 px-4 pt-4">
          {activeTab === "home" && <HomeScreen />}
          {activeTab === "transactions" && <TransactionsScreen />}
          {activeTab === "analytics" && (
            <AnalyticsScreen onOpenDrilldown={(kind) => setDrilldown(kind)} />
          )}
          {activeTab === "accounts" && (
            <AccountsScreen onOpenAddAccount={() => setAddAccountOpen(true)} />
          )}
        </main>

        <BottomNav onOpenAdd={() => setAddOpen(true)} />

        <AddEntryModal open={addOpen} onClose={() => setAddOpen(false)} />
        <AccountModal open={addAccountOpen} onClose={() => setAddAccountOpen(false)} />
        <SettingsModal open={settingsOpen} onClose={() => setSettingsOpen(false)} />
        <NotificationsModal open={notificationsOpen} onClose={() => setNotificationsOpen(false)} />
        <AnalyticsDrilldownModal kind={drilldown} onClose={() => setDrilldown(null)} />
      </div>
    </div>
  );
}

export function MizanApp() {
  return (
    <FinanceProvider>
      <MizanShell />
    </FinanceProvider>
  );
}
