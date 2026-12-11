"use client";

import { useFinance } from "@/context/FinanceContext";
import { Bell, Settings } from "lucide-react";

export function Header({
  onOpenNotifications,
  onOpenSettings,
  unreadCount,
}: {
  onOpenNotifications: () => void;
  onOpenSettings: () => void;
  unreadCount: number;
}) {
  const { lang, t, toggleLanguage } = useFinance();

  return (
    <header className="sticky top-0 z-30 bg-[#F7F9F8]/95 backdrop-blur-md border-b border-gray-200/60 px-4 py-3">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-[#1B6B46] to-[#26895B] flex items-center justify-center shadow-sm">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M12 3v18" /><path d="M5 7h14" />
              <path d="M5 7l-2.5 6a3 3 0 0 0 5 0L5 7z" />
              <path d="M19 7l-2.5 6a3 3 0 0 0 5 0L19 7z" />
              <path d="M8 21h8" />
            </svg>
          </div>
          <div className="flex items-baseline gap-1.5">
            <span className="text-lg font-bold tracking-tight text-gray-900">{t.brandName}</span>
            <span className="text-xs font-semibold text-[#1B6B46]">{t.brandSubtitle}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleLanguage}
            aria-label="Toggle language"
            className="flex items-center rounded-full bg-white border border-gray-200 p-0.5 text-xs font-semibold"
          >
            <span className={`px-2 py-1 rounded-full ${lang === "en" ? "bg-[#1B6B46] text-white" : "text-gray-600"}`}>
              EN
            </span>
            <span className={`px-2 py-1 rounded-full ${lang === "am" ? "bg-[#1B6B46] text-white" : "text-gray-600"}`}>
              አማ
            </span>
          </button>

          <button
            type="button"
            onClick={onOpenNotifications}
            aria-label="Notifications"
            className="relative w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-700"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            aria-label="Settings"
            className="w-9 h-9 rounded-full bg-white border border-gray-200 flex items-center justify-center text-gray-700"
          >
            <Settings className="w-4 h-4" />
          </button>
        </div>
      </div>
    </header>
  );
}
