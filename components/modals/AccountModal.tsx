"use client";

import { useState } from "react";
import { useFinance } from "@/context/FinanceContext";
import type { BankCode } from "@/lib/types";
import { X } from "lucide-react";

export function AccountModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { addAccount, lang } = useFinance();
  const [name, setName] = useState("");
  const [bank, setBank] = useState<BankCode>("CBE");
  const [mask, setMask] = useState("****0000");
  const [balance, setBalance] = useState("");

  if (!open) return null;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    await addAccount({
      name: name.trim(),
      bank,
      accountMask: mask.trim() || "****0000",
      balance: Number.parseFloat(balance) || 0,
    });
    setName("");
    setBalance("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold">{lang === "am" ? "አዲስ ሂሳብ ጨምር" : "Add Bank / Wallet"}</h3>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-3">
          <select value={bank} onChange={(e) => setBank(e.target.value as BankCode)} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
            <option value="CBE">Commercial Bank of Ethiopia (CBE)</option>
            <option value="telebirr">telebirr</option>
            <option value="BOA">Bank of Abyssinia</option>
            <option value="Awash">Awash Bank</option>
            <option value="Dashen">Dashen Bank</option>
            <option value="Cash">Cash Wallet</option>
          </select>
          <input type="text" required value={name} onChange={(e) => setName(e.target.value)} placeholder="Account name (e.g. CBE Main)" className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" />
          <div className="grid grid-cols-2 gap-2">
            <input type="text" value={mask} onChange={(e) => setMask(e.target.value)} placeholder="Mask (e.g. *0351)" className="rounded-xl border border-gray-200 px-3 py-2 text-sm" />
            <input type="number" step="0.01" value={balance} onChange={(e) => setBalance(e.target.value)} placeholder="Balance (ETB)" className="rounded-xl border border-gray-200 px-3 py-2 text-sm" />
          </div>
          <button type="submit" className="w-full rounded-2xl bg-[#1B6B46] py-3 text-sm font-bold text-white">
            {lang === "am" ? "ሂሳብ አስቀምጥ" : "Save Account"}
          </button>
        </form>
      </div>
    </div>
  );
}
