"use client";

import { useState } from "react";
import { useFinance } from "@/context/FinanceContext";
import { Database, Trash2, Webhook, X } from "lucide-react";

export function SettingsModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { storageMode, preferences, t, lang, toggleHideBalances, clearAllData } = useFinance();
  const [confirmClear, setConfirmClear] = useState(false);
  const [clearing, setClearing] = useState(false);

  if (!open) return null;

  const webhookUrl =
    typeof window !== "undefined" ? `${window.location.origin}/api/sms` : "/api/sms";

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <h3 className="text-base font-bold text-gray-900">{t.settingsTitle}</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        <label className="flex items-center justify-between rounded-2xl bg-[#F7F9F8] p-3 text-sm cursor-pointer">
          <div>
            <p className="font-semibold text-gray-800">
              {lang === "am" ? "ቀሪ ሂሳብ ደብቅ" : "Hide balances (Privacy mode)"}
            </p>
            <p className="text-xs text-gray-500">ETB ••••</p>
          </div>
          <input type="checkbox" checked={preferences.hideBalances} onChange={toggleHideBalances} className="w-4 h-4 accent-[#1B6B46]" />
        </label>

        <div className="rounded-2xl bg-[#F7F9F8] p-3 space-y-1.5 text-xs">
          <div className="flex items-center gap-2 font-semibold text-gray-800">
            <Database className="w-4 h-4 text-[#1B6B46]" />
            <span>
              Storage:{" "}
              {storageMode === "supabase" ? "Supabase PostgreSQL (Live)" : "LocalStorage Fallback"}
            </span>
          </div>
          <div className="flex items-center gap-2 font-semibold text-gray-800 pt-1">
            <Webhook className="w-4 h-4 text-[#1B6B46]" />
            <span>MacroDroid Webhook</span>
          </div>
          <p className="font-mono text-[11px] text-gray-600 break-all">POST {webhookUrl}</p>
        </div>

        {!confirmClear ? (
          <button
            type="button"
            onClick={() => setConfirmClear(true)}
            className="w-full inline-flex items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-2.5 text-xs font-bold text-rose-700"
          >
            <Trash2 className="w-3.5 h-3.5" />
            {t.resetAllTitle}
          </button>
        ) : (
          <div className="rounded-2xl border border-rose-200 bg-rose-50 p-3 space-y-2">
            <p className="text-xs font-semibold text-rose-900">
              {lang === "am"
                ? "ሁሉንም ሂሳቦች፣ ግብይቶች እና ብድሮች መሰረዝ ይፈልጋሉ?"
                : "Delete all accounts, transactions, and loans?"}
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setConfirmClear(false)} className="rounded-xl bg-white border border-gray-200 py-2 text-xs font-semibold">
                Cancel
              </button>
              <button
                type="button"
                disabled={clearing}
                onClick={async () => {
                  setClearing(true);
                  await clearAllData();
                  setClearing(false);
                  setConfirmClear(false);
                  onClose();
                }}
                className="rounded-xl bg-rose-600 py-2 text-xs font-bold text-white"
              >
                {clearing ? "Clearing..." : "Confirm Clear"}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
