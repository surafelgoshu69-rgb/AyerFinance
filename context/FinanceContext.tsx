"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import {
  getSupabaseBrowserClient,
  ingestParsedSmsIntoSupabase,
  isSupabaseConfigured,
  mapAccountRow,
  mapLoanRow,
  mapTransactionRow,
} from "@/lib/supabase";
import { parseBankSms, type ParsedSmsTransaction } from "@/lib/sms-parser";
import { translations } from "@/lib/i18n/translations";
import type {
  AccountRecord,
  BankCode,
  CategoryId,
  FinancePreferences,
  LoanRecord,
  TransactionRecord,
} from "@/lib/types";

export type AppTab = "home" | "transactions" | "analytics" | "accounts";

const LOCAL_STORAGE_KEY = "mizan_live_state_v1";
const PREFS_KEY = "mizan_prefs_v1";
const DEFAULT_PREFS: FinancePreferences = { language: "en", hideBalances: false };

const uid = () =>
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `id-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

interface AddManualPayload {
  accountId: string;
  direction: "IN" | "OUT";
  principalAmount: number;
  feesTotal: number;
  category: CategoryId;
  counterparty: string;
  isOwnTransfer: boolean;
}

interface AddLoanPayload {
  provider: string;
  label: string;
  accountId: string | null;
  principalBorrowed: number;
  dueDate: string;
}

interface FinanceContextValue {
  ready: boolean;
  storageMode: "supabase" | "local";
  accounts: AccountRecord[];
  transactions: TransactionRecord[];
  loans: LoanRecord[];
  preferences: FinancePreferences;
  lang: "en" | "am";
  t: (typeof translations)["en"] | (typeof translations)["am"];
  now: Date;
  activeTab: AppTab;
  setActiveTab: (tab: AppTab) => void;
  accountFilterId: string | null;
  setAccountFilterId: (id: string | null) => void;
  urlToast: string | null;
  clearUrlToast: () => void;
  toggleLanguage: () => void;
  toggleHideBalances: () => void;
  ingestSms: (
    parsed: ParsedSmsTransaction,
    isOwnTransfer?: boolean
  ) => Promise<{ status: "saved" | "duplicate" }>;
  addManualTransaction: (payload: AddManualPayload) => Promise<void>;
  toggleOwnTransfer: (txId: string) => Promise<void>;
  addAccount: (acc: {
    name: string;
    bank: BankCode;
    accountMask: string;
    balance: number;
  }) => Promise<void>;
  addLoan: (loan: AddLoanPayload) => Promise<void>;
  recordLoanPayment: (loanId: string, amount: number) => Promise<void>;
  clearAllData: () => Promise<void>;
}

const FinanceContext = createContext<FinanceContextValue | null>(null);

function bankColor(bank: BankCode): string {
  switch (bank) {
    case "CBE":
      return "#1B6B46";
    case "telebirr":
      return "#0EA5E9";
    case "BOA":
      return "#F59E0B";
    case "Awash":
      return "#2563EB";
    case "Dashen":
      return "#4F46E5";
    default:
      return "#64748B";
  }
}

export function FinanceProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [accounts, setAccounts] = useState<AccountRecord[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [loans, setLoans] = useState<LoanRecord[]>([]);
  const [preferences, setPreferences] = useState<FinancePreferences>(DEFAULT_PREFS);
  const [activeTab, setActiveTab] = useState<AppTab>("home");
  const [accountFilterId, setAccountFilterId] = useState<string | null>(null);
  const [urlToast, setUrlToast] = useState<string | null>(null);
  const [now, setNow] = useState<Date>(() => new Date());

  const supabaseMode = isSupabaseConfigured();

  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 60000);
    return () => clearInterval(id);
  }, []);

  const persistLocal = useCallback(
    (accs: AccountRecord[], txs: TransactionRecord[], lns: LoanRecord[]) => {
      if (typeof window === "undefined") return;
      localStorage.setItem(
        LOCAL_STORAGE_KEY,
        JSON.stringify({ accounts: accs, transactions: txs, loans: lns })
      );
    },
    []
  );

  useEffect(() => {
    let mounted = true;

    async function init() {
      try {
        const rawPrefs = localStorage.getItem(PREFS_KEY);
        if (rawPrefs && mounted) {
          setPreferences({ ...DEFAULT_PREFS, ...JSON.parse(rawPrefs) });
        }
      } catch {}

      const client = getSupabaseBrowserClient();
      if (client) {
        const [accRes, txRes, loanRes] = await Promise.all([
          client.from("accounts").select("*").order("last_sync_at", { ascending: false }),
          client.from("transactions").select("*").order("timestamp", { ascending: false }),
          client.from("loans").select("*").order("due_date", { ascending: true }),
        ]);

        if (!mounted) return;
        setAccounts((accRes.data ?? []).map(mapAccountRow));
        setTransactions((txRes.data ?? []).map(mapTransactionRow));
        setLoans((loanRes.data ?? []).map(mapLoanRow));
        setReady(true);
        return;
      }

      try {
        const raw = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (raw && mounted) {
          const parsed = JSON.parse(raw);
          setAccounts(parsed.accounts ?? []);
          setTransactions(parsed.transactions ?? []);
          setLoans(parsed.loans ?? []);
        }
      } catch {}
      if (mounted) setReady(true);
    }

    init();
    return () => {
      mounted = false;
    };
  }, []);

  const ingestSms = useCallback(
    async (parsed: ParsedSmsTransaction, isOwnTransfer = false) => {
      const client = getSupabaseBrowserClient();

      if (client) {
        const res = await ingestParsedSmsIntoSupabase(client, parsed, isOwnTransfer);
        if (res.status === "duplicate") return { status: "duplicate" as const };

        if (res.account) {
          setAccounts((prev) => {
            const exists = prev.some((a) => a.id === res.account!.id);
            return exists
              ? prev.map((a) => (a.id === res.account!.id ? res.account! : a))
              : [res.account!, ...prev];
          });
        }
        if (res.transaction) {
          setTransactions((prev) =>
            [res.transaction!, ...prev].sort(
              (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
            )
          );
        }
        return { status: "saved" as const };
      }

      const dupKey = `${parsed.bank.toUpperCase()}::${parsed.refNo.trim().toUpperCase()}`;
      if (
        transactions.some(
          (tx) => `${tx.bank.toUpperCase()}::${tx.refNo.trim().toUpperCase()}` === dupKey
        )
      ) {
        return { status: "duplicate" as const };
      }

      const tail = parsed.accountMask.slice(-4);
      const matched = accounts.find(
        (a) =>
          a.bank === parsed.bank &&
          (a.accountMask === parsed.accountMask ||
            (tail.length >= 4 && a.accountMask.slice(-4) === tail))
      );

      let nextAccounts: AccountRecord[];
      let accountId: string;

      if (matched) {
        accountId = matched.id;
        const nextBal =
          parsed.balanceAfter !== undefined
            ? parsed.balanceAfter
            : Number(
                (
                  matched.balance +
                  (parsed.direction === "IN" ? parsed.principalAmount : -parsed.totalDebited)
                ).toFixed(2)
              );
        nextAccounts = accounts.map((a) =>
          a.id === matched.id
            ? { ...a, balance: nextBal, lastSyncAt: parsed.timestamp, syncSource: "SMS" }
            : a
        );
      } else {
        accountId = uid();
        const newAcc: AccountRecord = {
          id: accountId,
          name:
            parsed.bank === "telebirr"
              ? "telebirr"
              : `${parsed.bank} (${parsed.accountMask.slice(-4)})`,
          bank: parsed.bank,
          accountMask: parsed.accountMask,
          balance:
            parsed.balanceAfter !== undefined
              ? parsed.balanceAfter
              : parsed.direction === "IN"
              ? parsed.principalAmount
              : 0,
          lastSyncAt: parsed.timestamp,
          syncSource: "SMS",
          color: bankColor(parsed.bank),
        };
        nextAccounts = [newAcc, ...accounts];
      }

      const newTx: TransactionRecord = {
        id: uid(),
        accountId,
        bank: parsed.bank,
        accountMask: parsed.accountMask,
        direction: parsed.direction,
        principalAmount: parsed.principalAmount,
        serviceCharge: parsed.serviceCharge,
        vat: parsed.vat,
        disasterRecoveryLevy: parsed.disasterRecoveryLevy,
        totalDebited: parsed.totalDebited,
        counterparty: parsed.counterparty,
        category: parsed.category,
        timestamp: parsed.timestamp,
        refNo: parsed.refNo,
        receiptUrl: parsed.receiptUrl,
        isOwnTransfer,
        source: "SMS",
      };

      const nextTxs = [newTx, ...transactions].sort(
        (a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime()
      );

      setAccounts(nextAccounts);
      setTransactions(nextTxs);
      persistLocal(nextAccounts, nextTxs, loans);
      return { status: "saved" as const };
    },
    [accounts, transactions, loans, persistLocal]
  );

  useEffect(() => {
    if (!ready || typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const smsParam = params.get("sms");
    if (!smsParam) return;

    const senderParam = params.get("sender") ?? undefined;
    const parsed = parseBankSms(smsParam, {
      sender: senderParam,
      fallbackIso: new Date().toISOString(),
    });

    window.history.replaceState({}, "", window.location.pathname);

    if (!parsed.ok || !parsed.transaction) {
      setUrlToast("URL SMS could not be recognized.");
      return;
    }

    ingestSms(parsed.transaction).then((res) => {
      setUrlToast(
        res.status === "saved"
          ? `Imported ${parsed.transaction!.bank} SMS (${parsed.transaction!.refNo})`
          : "Duplicate SMS skipped."
      );
    });
  }, [ready, ingestSms]);

  const updatePrefs = (updater: (prev: FinancePreferences) => FinancePreferences) => {
    setPreferences((prev) => {
      const next = updater(prev);
      if (typeof window !== "undefined") localStorage.setItem(PREFS_KEY, JSON.stringify(next));
      return next;
    });
  };

  const addAccount = async (input: {
    name: string;
    bank: BankCode;
    accountMask: string;
    balance: number;
  }) => {
    const client = getSupabaseBrowserClient();
    const nowIso = new Date().toISOString();
    const color = bankColor(input.bank);

    if (client) {
      const { data } = await client
        .from("accounts")
        .insert({
          name: input.name,
          bank: input.bank,
          account_mask: input.accountMask,
          balance: input.balance,
          last_sync_at: nowIso,
          sync_source: "Manual",
          color,
        })
        .select("*")
        .single();
      if (data) setAccounts((prev) => [mapAccountRow(data), ...prev]);
      return;
    }

    const newAcc: AccountRecord = {
      id: uid(),
      ...input,
      lastSyncAt: nowIso,
      syncSource: "Manual",
      color,
    };
    const nextAccs = [newAcc, ...accounts];
    setAccounts(nextAccs);
    persistLocal(nextAccs, transactions, loans);
  };

  const addManualTransaction = async (payload: AddManualPayload) => {
    const target = accounts.find((a) => a.id === payload.accountId) ?? accounts[0];
    if (!target) return;

    const nowIso = new Date().toISOString();
    const totalDebited =
      payload.direction === "OUT"
        ? Number((payload.principalAmount + payload.feesTotal).toFixed(2))
        : payload.principalAmount;
    const nextBal = Number(
      (
        target.balance +
        (payload.direction === "IN" ? payload.principalAmount : -totalDebited)
      ).toFixed(2)
    );
    const refNo = `MAN-${Date.now().toString(36).toUpperCase()}`;

    const client = getSupabaseBrowserClient();
    if (client) {
      await client
        .from("accounts")
        .update({ balance: nextBal, last_sync_at: nowIso })
        .eq("id", target.id);

      const { data: txData } = await client
        .from("transactions")
        .insert({
          account_id: target.id,
          bank: target.bank,
          account_mask: target.accountMask,
          direction: payload.direction,
          principal_amount: payload.principalAmount,
          service_charge: payload.feesTotal,
          vat: 0,
          disaster_recovery_levy: 0,
          total_debited: totalDebited,
          counterparty: payload.counterparty.trim() || "Manual Entry",
          category: payload.category,
          timestamp: nowIso,
          ref_no: refNo,
          is_own_transfer: payload.isOwnTransfer,
          source: "Manual",
        })
        .select("*")
        .single();

      setAccounts((prev) =>
        prev.map((a) => (a.id === target.id ? { ...a, balance: nextBal, lastSyncAt: nowIso } : a))
      );
      if (txData) setTransactions((prev) => [mapTransactionRow(txData), ...prev]);
      return;
    }

    const newTx: TransactionRecord = {
      id: uid(),
      accountId: target.id,
      bank: target.bank,
      accountMask: target.accountMask,
      direction: payload.direction,
      principalAmount: payload.principalAmount,
      serviceCharge: payload.feesTotal,
      vat: 0,
      disasterRecoveryLevy: 0,
      totalDebited,
      counterparty: payload.counterparty.trim() || "Manual Entry",
      category: payload.category,
      timestamp: nowIso,
      refNo,
      isOwnTransfer: payload.isOwnTransfer,
      source: "Manual",
    };

    const nextAccs = accounts.map((a) =>
      a.id === target.id ? { ...a, balance: nextBal, lastSyncAt: nowIso } : a
    );
    const nextTxs = [newTx, ...transactions];
    setAccounts(nextAccs);
    setTransactions(nextTxs);
    persistLocal(nextAccs, nextTxs, loans);
  };

  const toggleOwnTransfer = async (txId: string) => {
    const target = transactions.find((tx) => tx.id === txId);
    if (!target) return;
    const nextVal = !target.isOwnTransfer;

    const client = getSupabaseBrowserClient();
    if (client) {
      await client.from("transactions").update({ is_own_transfer: nextVal }).eq("id", txId);
    }

    const nextTxs = transactions.map((tx) =>
      tx.id === txId ? { ...tx, isOwnTransfer: nextVal } : tx
    );
    setTransactions(nextTxs);
    if (!client) persistLocal(accounts, nextTxs, loans);
  };

  const addLoan = async (loan: AddLoanPayload) => {
    const client = getSupabaseBrowserClient();
    if (client) {
      const { data } = await client
        .from("loans")
        .insert({
          provider: loan.provider,
          label: loan.label,
          account_id: loan.accountId,
          principal_borrowed: loan.principalBorrowed,
          repaid_amount: 0,
          remaining_amount: loan.principalBorrowed,
          due_date: loan.dueDate,
        })
        .select("*")
        .single();
      if (data) setLoans((prev) => [...prev, mapLoanRow(data)]);
      return;
    }

    const newLoan: LoanRecord = {
      id: uid(),
      provider: loan.provider,
      label: loan.label,
      accountId: loan.accountId,
      principalBorrowed: loan.principalBorrowed,
      repaidAmount: 0,
      remainingAmount: loan.principalBorrowed,
      dueDate: loan.dueDate,
    };
    const nextLoans = [...loans, newLoan];
    setLoans(nextLoans);
    persistLocal(accounts, transactions, nextLoans);
  };

  const recordLoanPayment = async (loanId: string, amount: number) => {
    const loan = loans.find((l) => l.id === loanId);
    if (!loan || amount <= 0) return;
    const payAmt = Math.min(amount, loan.remainingAmount);
    const nextRepaid = Number((loan.repaidAmount + payAmt).toFixed(2));
    const nextRem = Number(Math.max(0, loan.remainingAmount - payAmt).toFixed(2));

    const client = getSupabaseBrowserClient();
    if (client) {
      await client
        .from("loans")
        .update({ repaid_amount: nextRepaid, remaining_amount: nextRem })
        .eq("id", loanId);
    }

    const nextLoans = loans.map((l) =>
      l.id === loanId ? { ...l, repaidAmount: nextRepaid, remainingAmount: nextRem } : l
    );
    setLoans(nextLoans);
    if (!client) persistLocal(accounts, transactions, nextLoans);
  };

  const clearAllData = async () => {
    if (supabaseMode) {
      await fetch("/api/reset", { method: "POST" });
    }
    if (typeof window !== "undefined") {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
    setAccounts([]);
    setTransactions([]);
    setLoans([]);
    setAccountFilterId(null);
  };

  const lang = preferences.language;
  const t = translations[lang];

  return (
    <FinanceContext.Provider
      value={{
        ready,
        storageMode: supabaseMode ? "supabase" : "local",
        accounts,
        transactions,
        loans,
        preferences,
        lang,
        t,
        now,
        activeTab,
        setActiveTab,
        accountFilterId,
        setAccountFilterId,
        urlToast,
        clearUrlToast: () => setUrlToast(null),
        toggleLanguage: () =>
          updatePrefs((p) => ({ ...p, language: p.language === "en" ? "am" : "en" })),
        toggleHideBalances: () =>
          updatePrefs((p) => ({ ...p, hideBalances: !p.hideBalances })),
        ingestSms,
        addManualTransaction,
        toggleOwnTransfer,
        addAccount,
        addLoan,
        recordLoanPayment,
        clearAllData,
      }}
    >
      {children}
    </FinanceContext.Provider>
  );
}

export function useFinance() {
  const ctx = useContext(FinanceContext);
  if (!ctx) throw new Error("useFinance must be used inside FinanceProvider");
  return ctx;
}
