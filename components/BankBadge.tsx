import type { BankCode } from "@/lib/types";
import { Landmark, Smartphone, Wallet } from "lucide-react";

const STYLE: Record<BankCode, string> = {
  CBE: "bg-emerald-50 border-emerald-200 text-[#1B6B46]",
  telebirr: "bg-sky-50 border-sky-200 text-sky-700",
  BOA: "bg-amber-50 border-amber-200 text-amber-700",
  Awash: "bg-blue-50 border-blue-200 text-blue-700",
  Dashen: "bg-indigo-50 border-indigo-200 text-indigo-700",
  Cash: "bg-slate-100 border-slate-200 text-slate-700",
};

export function BankIcon({ bank, className = "w-9 h-9" }: { bank: BankCode; className?: string }) {
  return (
    <div
      className={`${className} rounded-xl border ${STYLE[bank] ?? STYLE.Cash} flex items-center justify-center shrink-0`}
    >
      {bank === "telebirr" ? (
        <Smartphone className="w-4 h-4" />
      ) : bank === "Cash" ? (
        <Wallet className="w-4 h-4" />
      ) : (
        <Landmark className="w-4 h-4" />
      )}
    </div>
  );
}

export function BankPill({ bank }: { bank: BankCode }) {
  return (
    <span
      className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold border ${
        STYLE[bank] ?? STYLE.Cash
      }`}
    >
      {bank}
    </span>
  );
}
