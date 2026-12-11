import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import type { AccountRecord, BankCode, LoanRecord, TransactionRecord } from "@/lib/types";
import type { ParsedSmsTransaction } from "@/lib/sms-parser";

const BANK_COLORS: Record<BankCode, string> = {
  CBE: "#1B6B46",
  telebirr: "#0EA5E9",
  BOA: "#F59E0B",
  Awash: "#2563EB",
  Dashen: "#4F46E5",
  Cash: "#64748B",
};

export function isSupabaseConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
  );
}

let browserClient: SupabaseClient | null = null;

export function getSupabaseBrowserClient(): SupabaseClient | null {
  if (!isSupabaseConfigured()) return null;
  if (!browserClient) {
    browserClient = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
    );
  }
  return browserClient;
}

export function getSupabaseServerClient(): SupabaseClient | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

export function mapAccountRow(row: Record<string, unknown>): AccountRecord {
  return {
    id: String(row.id),
    name: String(row.name),
    bank: row.bank as BankCode,
    accountMask: String(row.account_mask),
    balance: Number(row.balance ?? 0),
    lastSyncAt: String(row.last_sync_at),
    syncSource: (row.sync_source as "SMS" | "Manual") ?? "SMS",
    color: String(row.color ?? "#1B6B46"),
  };
}

export function mapTransactionRow(row: Record<string, unknown>): TransactionRecord {
  return {
    id: String(row.id),
    accountId: String(row.account_id),
    bank: row.bank as BankCode,
    accountMask: String(row.account_mask),
    direction: row.direction as "IN" | "OUT",
    principalAmount: Number(row.principal_amount ?? 0),
    serviceCharge: Number(row.service_charge ?? 0),
    vat: Number(row.vat ?? 0),
    disasterRecoveryLevy: Number(row.disaster_recovery_levy ?? 0),
    totalDebited: Number(row.total_debited ?? 0),
    counterparty: String(row.counterparty),
    category: row.category as TransactionRecord["category"],
    timestamp: String(row.timestamp),
    refNo: String(row.ref_no),
    receiptUrl: row.receipt_url ? String(row.receipt_url) : undefined,
    isOwnTransfer: Boolean(row.is_own_transfer),
    source: (row.source as "SMS" | "Manual") ?? "SMS",
  };
}

export function mapLoanRow(row: Record<string, unknown>): LoanRecord {
  return {
    id: String(row.id),
    provider: String(row.provider),
    label: String(row.label),
    accountId: row.account_id ? String(row.account_id) : null,
    principalBorrowed: Number(row.principal_borrowed ?? 0),
    repaidAmount: Number(row.repaid_amount ?? 0),
    remainingAmount: Number(row.remaining_amount ?? 0),
    dueDate: String(row.due_date),
  };
}

export async function ingestParsedSmsIntoSupabase(
  client: SupabaseClient,
  parsed: ParsedSmsTransaction,
  isOwnTransfer = false
): Promise<{
  status: "saved" | "duplicate";
  account?: AccountRecord;
  transaction?: TransactionRecord;
}> {
  const { data: existingTx } = await client
    .from("transactions")
    .select("id")
    .eq("bank", parsed.bank)
    .eq("ref_no", parsed.refNo)
    .maybeSingle();

  if (existingTx) {
    return { status: "duplicate" };
  }

  const { data: bankAccounts } = await client
    .from("accounts")
    .select("*")
    .eq("bank", parsed.bank);

  const maskTail = parsed.accountMask.slice(-4);
  const matched = (bankAccounts ?? []).find(
    (a) =>
      a.account_mask === parsed.accountMask ||
      (maskTail.length >= 4 && String(a.account_mask).slice(-4) === maskTail)
  );

  let accountRow: Record<string, unknown>;

  if (matched) {
    const nextBalance =
      parsed.balanceAfter !== undefined
        ? parsed.balanceAfter
        : Number(
            (
              Number(matched.balance) +
              (parsed.direction === "IN" ? parsed.principalAmount : -parsed.totalDebited)
            ).toFixed(2)
          );

    const { data: updatedAcc, error: accErr } = await client
      .from("accounts")
      .update({
        balance: nextBalance,
        last_sync_at: parsed.timestamp,
        sync_source: "SMS",
      })
      .eq("id", matched.id)
      .select("*")
      .single();

    if (accErr) throw accErr;
    accountRow = updatedAcc;
  } else {
    const initialBal =
      parsed.balanceAfter !== undefined
        ? parsed.balanceAfter
        : parsed.direction === "IN"
        ? parsed.principalAmount
        : 0;

    const { data: insertedAcc, error: accErr } = await client
      .from("accounts")
      .insert({
        name:
          parsed.bank === "telebirr"
            ? "telebirr"
            : `${parsed.bank} (${parsed.accountMask.slice(-4)})`,
        bank: parsed.bank,
        account_mask: parsed.accountMask,
        balance: initialBal,
        last_sync_at: parsed.timestamp,
        sync_source: "SMS",
        color: BANK_COLORS[parsed.bank] ?? "#1B6B46",
      })
      .select("*")
      .single();

    if (accErr) throw accErr;
    accountRow = insertedAcc;
  }

  const { data: insertedTx, error: txErr } = await client
    .from("transactions")
    .insert({
      account_id: accountRow.id,
      bank: parsed.bank,
      account_mask: parsed.accountMask,
      direction: parsed.direction,
      principal_amount: parsed.principalAmount,
      service_charge: parsed.serviceCharge,
      vat: parsed.vat,
      disaster_recovery_levy: parsed.disasterRecoveryLevy,
      total_debited: parsed.totalDebited,
      counterparty: parsed.counterparty,
      category: parsed.category,
      timestamp: parsed.timestamp,
      ref_no: parsed.refNo,
      receipt_url: parsed.receiptUrl ?? null,
      is_own_transfer: isOwnTransfer,
      source: "SMS",
    })
    .select("*")
    .single();

  if (txErr) {
    if (txErr.code === "23505") return { status: "duplicate" };
    throw txErr;
  }

  return {
    status: "saved",
    account: mapAccountRow(accountRow),
    transaction: mapTransactionRow(insertedTx),
  };
}
