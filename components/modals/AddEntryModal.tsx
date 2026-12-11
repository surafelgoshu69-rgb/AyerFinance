"use client";

import { useMemo, useState } from "react";
import { useFinance } from "@/context/FinanceContext";
import { parseBankSms } from "@/lib/sms-parser";
import { CATEGORY_LABELS } from "@/lib/i18n/translations";
import { formatEtb } from "@/lib/formatters";
import type { CategoryId } from "@/lib/types";
import { AlertCircle, CheckCircle2, X } from "lucide-react";

const SAMPLE_SMS = {
  cbeCredit:
    "Dear Tadesse your Account 1*********0351 has been Credited with ETB 1,400.00 from Yilikal Enideg, on 02/11/2025 at 15:08:57 with Ref No FT25306MMDWF Your Current Balance is ETB 31,404.38. Thank you for Banking with CBE! https://apps.cbe.com.et:100/?id=FT25306MMDWF87960351",
  cbeOut:
    "Dear Habtesilasie Ayisheshim Kassa You have successfully transferred ETB10350.00 from account 1********7976 to account 1********8254 (Bethlehem Tamir Liyew). Service charge of ETB 3.00 and VAT(15%) of ETB0.45 and Disaster Recovery(5%) of 0.15 with total of ETB10,353.60 .Your current balance is ETB15.29. Thanks for Banking with CBE. https://mbreciept.cbe.com.et/v2-hfHCxHAT4zqTiE4Dx1wT",
  telebirrIn:
    "Dear Customer, You have received ETB 2,850.00 from Dawit Mekonnen (+251911****24) on 2026-12-10 11:20:05. Your current telebirr account balance is ETB 2,850.00. Your transaction number is BKH9482710.",
};

const CATEGORIES: CategoryId[] = [
  "People",
  "Food & drink",
  "Cash withdrawal",
  "Transfer",
  "Shopping",
  "Airtime & data",
  "Utilities",
  "Other",
];

export function AddEntryModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { accounts, transactions, lang, t, ingestSms, addManualTransaction, addLoan } =
    useFinance();

  const [tab, setTab] = useState<"sms" | "manual" | "loan">("sms");
  const [rawSms, setRawSms] = useState("");
  const [smsOwn, setSmsOwn] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [accountId, setAccountId] = useState("");
  const [direction, setDirection] = useState<"OUT" | "IN">("OUT");
  const [amount, setAmount] = useState("");
  const [fees, setFees] = useState("");
  const [category, setCategory] = useState<CategoryId>("Food & drink");
  const [counterparty, setCounterparty] = useState("");
  const [manualOwn, setManualOwn] = useState(false);

  const [loanProvider, setLoanProvider] = useState("Endekise");
  const [loanLabel, setLoanLabel] = useState("Cash credit");
  const [loanAmount, setLoanAmount] = useState("");
  const [loanDue, setLoanDue] = useState(() =>
    new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)
  );

  const liveParse = useMemo(() => {
    if (!rawSms.trim()) return null;
    return parseBankSms(rawSms, { fallbackIso: new Date().toISOString() });
  }, [rawSms]);

  const isDuplicate = useMemo(() => {
    if (!liveParse?.ok || !liveParse.transaction) return false;
    const key = `${liveParse.transaction.bank.toUpperCase()}::${liveParse.transaction.refNo.toUpperCase()}`;
    return transactions.some(
      (tx) => `${tx.bank.toUpperCase()}::${tx.refNo.toUpperCase()}` === key
    );
  }, [liveParse, transactions]);

  if (!open) return null;

  const handleSaveSms = async () => {
    if (!liveParse?.ok || !liveParse.transaction) {
      setErrorMsg(t.parseFailed);
      return;
    }
    setSaving(true);
    const res = await ingestSms(liveParse.transaction, smsOwn);
    setSaving(false);
    if (res.status === "duplicate") {
      setErrorMsg(t.duplicateDetected);
      return;
    }
    setRawSms("");
    setSmsOwn(false);
    setErrorMsg(null);
    onClose();
  };

  const handleSaveManual = async (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number.parseFloat(amount);
    if (!Number.isFinite(num) || num <= 0 || accounts.length === 0) return;
    setSaving(true);
    await addManualTransaction({
      accountId: accountId || accounts[0].id,
      direction,
      principalAmount: num,
      feesTotal: Number.parseFloat(fees) || 0,
      category,
      counterparty,
      isOwnTransfer: manualOwn,
    });
    setSaving(false);
    setAmount("");
    setFees("");
    setCounterparty("");
    onClose();
  };

  const handleSaveLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number.parseFloat(loanAmount);
    if (!Number.isFinite(amt) || amt <= 0) return;
    setSaving(true);
    await addLoan({
      provider: loanProvider.trim() || "Endekise",
      label: loanLabel.trim() || "Cash credit",
      accountId: accounts[0]?.id ?? null,
      principalBorrowed: amt,
      dueDate: new Date(`${loanDue}T23:59:00+03:00`).toISOString(),
    });
    setSaving(false);
    setLoanAmount("");
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-t-3xl sm:rounded-3xl bg-white p-5 max-h-[90dvh] overflow-y-auto shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <div className="flex gap-1 rounded-full bg-gray-100 p-1">
            {(
              [
                { id: "sms", label: t.pasteSmsTab },
                { id: "manual", label: t.manualEntryTab },
                { id: "loan", label: t.addLoanTab },
              ] as const
            ).map((x) => (
              <button
                key={x.id}
                type="button"
                onClick={() => {
                  setTab(x.id);
                  setErrorMsg(null);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                  tab === x.id ? "bg-[#1B6B46] text-white" : "text-gray-600"
                }`}
              >
                {x.label}
              </button>
            ))}
          </div>
          <button type="button" onClick={onClose} className="w-8 h-8 rounded-full bg-gray-100 flex items-center justify-center">
            <X className="w-4 h-4" />
          </button>
        </div>

        {tab === "sms" && (
          <div className="space-y-3">
            <p className="text-xs text-gray-500">{t.pasteSmsHint}</p>
            <div>
              <p className="text-[11px] text-gray-400 mb-1.5">{t.sampleButtonsLabel}</p>
              <div className="flex flex-wrap gap-1.5">
                <button type="button" onClick={() => setRawSms(SAMPLE_SMS.cbeCredit)} className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#1B6B46] text-[11px] font-semibold">
                  CBE Credit
                </button>
                <button type="button" onClick={() => setRawSms(SAMPLE_SMS.cbeOut)} className="px-2.5 py-1 rounded-full bg-emerald-50 text-[#1B6B46] text-[11px] font-semibold">
                  CBE Transfer Out
                </button>
                <button type="button" onClick={() => setRawSms(SAMPLE_SMS.telebirrIn)} className="px-2.5 py-1 rounded-full bg-sky-50 text-sky-700 text-[11px] font-semibold">
                  telebirr Credit
                </button>
              </div>
            </div>

            <textarea
              rows={4}
              value={rawSms}
              onChange={(e) => {
                setRawSms(e.target.value);
                setErrorMsg(null);
              }}
              placeholder="Paste raw CBE or telebirr SMS..."
              className="w-full rounded-2xl border border-gray-200 p-3 text-xs focus:outline-none focus:border-[#1B6B46]"
            />

            {liveParse?.ok && liveParse.transaction && (
              <div className="rounded-2xl bg-[#F7F9F8] border border-emerald-200 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between font-bold text-[#1B6B46]">
                  <span className="flex items-center gap-1"><CheckCircle2 className="w-3.5 h-3.5" /> {t.parsePreview} ({liveParse.transaction.bank})</span>
                  <span className="font-mono text-[10px] text-gray-500">{liveParse.transaction.refNo}</span>
                </div>
                <p>
                  {liveParse.transaction.direction === "IN" ? t.moneyIn : t.moneyOut}:{" "}
                  <strong>{formatEtb(liveParse.transaction.principalAmount)}</strong> · Fees:{" "}
                  <strong>
                    {formatEtb(
                      liveParse.transaction.serviceCharge +
                        liveParse.transaction.vat +
                        liveParse.transaction.disasterRecoveryLevy
                    )}
                  </strong>
                </p>
                <p className="truncate">{liveParse.transaction.counterparty}</p>
                {liveParse.transaction.balanceAfter !== undefined && (
                  <p>Balance after: <strong>{formatEtb(liveParse.transaction.balanceAfter)}</strong></p>
                )}
                {isDuplicate && (
                  <p className="text-amber-700 font-semibold flex items-center gap-1">
                    <AlertCircle className="w-3.5 h-3.5" /> {t.duplicateDetected}
                  </p>
                )}
                <label className="flex items-center gap-2 pt-1">
                  <input type="checkbox" checked={smsOwn} onChange={(e) => setSmsOwn(e.target.checked)} className="accent-[#1B6B46]" />
                  <span>{t.markOwnTransfer}</span>
                </label>
              </div>
            )}

            {rawSms.trim() && liveParse && !liveParse.ok && (
              <p className="text-xs text-rose-600 flex items-center gap-1"><AlertCircle className="w-3.5 h-3.5" /> {t.parseFailed}</p>
            )}
            {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}

            <button
              type="button"
              disabled={!liveParse?.ok || isDuplicate || saving}
              onClick={handleSaveSms}
              className="w-full rounded-2xl bg-[#1B6B46] py-3 text-sm font-bold text-white disabled:opacity-40"
            >
              {t.saveTransaction}
            </button>
          </div>
        )}

        {tab === "manual" && (
          <form onSubmit={handleSaveManual} className="space-y-3">
            {accounts.length === 0 ? (
              <p className="text-xs text-amber-700 bg-amber-50 p-3 rounded-xl">
                {t.emptyAccountsHint}
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2">
                  <button type="button" onClick={() => setDirection("OUT")} className={`py-2 rounded-xl text-xs font-bold border ${direction === "OUT" ? "bg-orange-50 border-orange-300 text-orange-900" : "border-gray-200 text-gray-500"}`}>
                    {t.moneyOut}
                  </button>
                  <button type="button" onClick={() => setDirection("IN")} className={`py-2 rounded-xl text-xs font-bold border ${direction === "IN" ? "bg-emerald-50 border-emerald-300 text-emerald-900" : "border-gray-200 text-gray-500"}`}>
                    {t.moneyIn}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <input type="number" step="0.01" required value={amount} onChange={(e) => setAmount(e.target.value)} placeholder={t.amountLabel} className="rounded-xl border border-gray-200 px-3 py-2 text-sm" />
                  <input type="number" step="0.01" value={fees} onChange={(e) => setFees(e.target.value)} placeholder={t.feeLabel} className="rounded-xl border border-gray-200 px-3 py-2 text-sm" />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select value={accountId || accounts[0].id} onChange={(e) => setAccountId(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
                    {accounts.map((a) => <option key={a.id} value={a.id}>{a.name}</option>)}
                  </select>
                  <select value={category} onChange={(e) => setCategory(e.target.value as CategoryId)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm bg-white">
                    {CATEGORIES.map((c) => <option key={c} value={c}>{CATEGORY_LABELS[c][lang]}</option>)}
                  </select>
                </div>
                <input type="text" required value={counterparty} onChange={(e) => setCounterparty(e.target.value)} placeholder={t.counterpartyLabel} className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" />
                <label className="flex items-center gap-2 text-xs">
                  <input type="checkbox" checked={manualOwn} onChange={(e) => setManualOwn(e.target.checked)} className="accent-[#1B6B46]" />
                  <span>{t.markOwnTransfer}</span>
                </label>
                <button type="submit" disabled={saving} className="w-full rounded-2xl bg-[#1B6B46] py-3 text-sm font-bold text-white">
                  {t.saveTransaction}
                </button>
              </>
            )}
          </form>
        )}

        {tab === "loan" && (
          <form onSubmit={handleSaveLoan} className="space-y-3">
            <input type="text" required value={loanProvider} onChange={(e) => setLoanProvider(e.target.value)} placeholder="Provider (e.g. Endekise)" className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" />
            <input type="text" required value={loanLabel} onChange={(e) => setLoanLabel(e.target.value)} placeholder="Label (e.g. Cash credit)" className="w-full rounded-xl border border-gray-200 px-3 py-2 text-sm" />
            <div className="grid grid-cols-2 gap-2">
              <input type="number" step="0.01" required value={loanAmount} onChange={(e) => setLoanAmount(e.target.value)} placeholder="Amount (ETB)" className="rounded-xl border border-gray-200 px-3 py-2 text-sm" />
              <input type="date" required value={loanDue} onChange={(e) => setLoanDue(e.target.value)} className="rounded-xl border border-gray-200 px-3 py-2 text-sm" />
            </div>
            <button type="submit" disabled={saving} className="w-full rounded-2xl bg-[#1B6B46] py-3 text-sm font-bold text-white">
              {t.saveTransaction}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
