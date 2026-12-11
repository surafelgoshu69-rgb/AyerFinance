import type { BankCode, CategoryId, TransactionDirection } from "@/lib/types";

export interface ParsedSmsTransaction {
  bank: BankCode;
  accountMask: string;
  toAccount?: string;
  direction: TransactionDirection;
  principalAmount: number;
  serviceCharge: number;
  vat: number;
  disasterRecoveryLevy: number;
  totalDebited: number;
  counterparty: string;
  category: CategoryId;
  timestamp: string;
  refNo: string;
  receiptUrl?: string;
  balanceAfter?: number;
  parserId: string;
}

export interface SmsParserPlugin {
  id: string;
  bank: BankCode;
  displayName: string;
  canParse: (sms: string, senderHint?: string) => boolean;
  parse: (sms: string, fallbackIso?: string) => ParsedSmsTransaction | null;
}

function parseMoney(raw?: string): number {
  if (!raw) return 0;
  const num = Number.parseFloat(raw.replace(/,/g, "").trim());
  return Number.isFinite(num) ? num : 0;
}

function inferCategory(text: string): CategoryId {
  const hay = text.toLowerCase();
  if (/ethio\s*telecom|airtime|safaricom|package|recharge/.test(hay)) return "Airtime & data";
  if (/electric|eeu|water|aawsa|utility|dstv/.test(hay)) return "Utilities";
  if (/cafe|coffee|restaurant|hotel|supermarket|shoa|fresh\s*corner|tomoca|kaldi/.test(hay)) {
    return "Food & drink";
  }
  if (/atm|cash\s*withdraw|agent/.test(hay)) return "Cash withdrawal";
  if (/mall|shop|mart|pharmacy|electronics|store/.test(hay)) return "Shopping";
  return "People";
}

function parseSlashDateTime(dateStr?: string, timeStr?: string, fallbackIso?: string): string {
  if (dateStr && timeStr) {
    const [dd, mm, yyyy] = dateStr.split("/");
    if (dd && mm && yyyy) {
      return `${yyyy}-${mm.padStart(2, "0")}-${dd.padStart(2, "0")}T${timeStr}+03:00`;
    }
  }
  return fallbackIso ?? new Date().toISOString();
}

function parseTelebirrTimestamp(sms: string, fallbackIso?: string): string {
  const iso = sms.match(/(\d{4}-\d{2}-\d{2})\s+(\d{2}:\d{2}:\d{2})/);
  if (iso) return `${iso[1]}T${iso[2]}+03:00`;
  const slash = sms.match(/(\d{2})\/(\d{2})\/(\d{4})\s+(?:at\s+)?(\d{2}:\d{2}:\d{2})/i);
  if (slash) return `${slash[3]}-${slash[2]}-${slash[1]}T${slash[4]}+03:00`;
  return fallbackIso ?? new Date().toISOString();
}

function extractUrlRef(url?: string): string | undefined {
  if (!url) return undefined;
  try {
    const parsed = new URL(url);
    return parsed.searchParams.get("id") ?? parsed.pathname.split("/").filter(Boolean).pop();
  } catch {
    return url.split("/").filter(Boolean).pop();
  }
}

export const SMS_PARSERS: SmsParserPlugin[] = [
  {
    id: "cbe-credit-en",
    bank: "CBE",
    displayName: "CBE Credit",
    canParse: (sms, sender) =>
      /Account\s+[0-9*]+\s+has\s+been\s+Credited\s+with\s+ETB/i.test(sms) &&
      (/CBE/i.test(sms) || /CBE/i.test(sender ?? "")),
    parse: (sms, fallbackIso) => {
      const m = sms.match(
        /Account\s+([0-9*]+)\s+has\s+been\s+Credited\s+with\s+ETB\s*([\d,]+(?:\.\d{1,2})?)\s+from\s+(.+?),\s*on\s+(\d{2}\/\d{2}\/\d{4})\s+at\s+(\d{2}:\d{2}:\d{2})\s+with\s+Ref\s+No\s+([A-Za-z0-9_-]+)/i
      );
      if (!m) return null;
      const [, accountMask, amtRaw, partyRaw, dStr, tStr, refNo] = m;
      const principalAmount = parseMoney(amtRaw);
      const balMatch = sms.match(/Current\s+Balance\s+is\s+ETB\s*([\d,]+(?:\.\d{1,2})?)/i);
      const urlMatch = sms.match(/(https?:\/\/[^\s]*cbe\.com\.et[^\s]*)/i);
      return {
        bank: "CBE",
        accountMask: accountMask.trim(),
        direction: "IN",
        principalAmount,
        serviceCharge: 0,
        vat: 0,
        disasterRecoveryLevy: 0,
        totalDebited: principalAmount,
        counterparty: partyRaw.trim(),
        category: inferCategory(`${partyRaw} ${sms}`),
        timestamp: parseSlashDateTime(dStr, tStr, fallbackIso),
        refNo: refNo.trim(),
        receiptUrl: urlMatch?.[1],
        balanceAfter: balMatch ? parseMoney(balMatch[1]) : undefined,
        parserId: "cbe-credit-en",
      };
    },
  },
  {
    id: "cbe-transfer-out-en",
    bank: "CBE",
    displayName: "CBE Transfer Out",
    canParse: (sms, sender) =>
      /successfully\s+transferred\s+ETB\s*[\d,]+/i.test(sms) &&
      /from\s+account\s+[0-9*]+/i.test(sms) &&
      (/CBE|cbe\.com\.et/i.test(sms) || /CBE/i.test(sender ?? "")),
    parse: (sms, fallbackIso) => {
      const m = sms.match(
        /successfully\s+transferred\s+ETB\s*([\d,]+(?:\.\d{1,2})?)\s+from\s+account\s+([0-9*]+)\s+to\s+account\s+([0-9*]+)\s*\(([^)]+)\)/i
      );
      if (!m) return null;
      const [, amtRaw, accountMask, toAccount, partyRaw] = m;
      const principalAmount = parseMoney(amtRaw);
      const serviceCharge = parseMoney(
        sms.match(/Service\s+charge\s+of\s+(?:ETB\s*)?([\d,]+(?:\.\d{1,2})?)/i)?.[1]
      );
      const vat = parseMoney(
        sms.match(/VAT\s*(?:\(\d+%\))?\s+of\s+(?:ETB\s*)?([\d,]+(?:\.\d{1,2})?)/i)?.[1]
      );
      const disasterRecoveryLevy = parseMoney(
        sms.match(/Disaster\s+Recovery\s*(?:\(\d+%\))?\s+of\s+(?:ETB\s*)?([\d,]+(?:\.\d{1,2})?)/i)?.[1]
      );
      const totalMatch = sms.match(/with\s+total\s+of\s+(?:ETB\s*)?([\d,]+(?:\.\d{1,2})?)/i);
      const balMatch = sms.match(/current\s+balance\s+is\s+ETB\s*([\d,]+(?:\.\d{1,2})?)/i);
      const urlMatch = sms.match(/(https?:\/\/[^\s]*cbe\.com\.et[^\s]*)/i);
      const explicitRef = sms.match(/Ref\s+No\s+([A-Za-z0-9_-]+)/i)?.[1];
      const receiptUrl = urlMatch?.[1];

      return {
        bank: "CBE",
        accountMask: accountMask.trim(),
        toAccount: toAccount.trim(),
        direction: "OUT",
        principalAmount,
        serviceCharge,
        vat,
        disasterRecoveryLevy,
        totalDebited: totalMatch
          ? parseMoney(totalMatch[1])
          : Number((principalAmount + serviceCharge + vat + disasterRecoveryLevy).toFixed(2)),
        counterparty: partyRaw.trim(),
        category: inferCategory(`${partyRaw} ${sms}`),
        timestamp: fallbackIso ?? new Date().toISOString(),
        refNo: explicitRef ?? extractUrlRef(receiptUrl) ?? `CBE-${Date.now()}`,
        receiptUrl,
        balanceAfter: balMatch ? parseMoney(balMatch[1]) : undefined,
        parserId: "cbe-transfer-out-en",
      };
    },
  },
  {
    id: "cbe-debit-en",
    bank: "CBE",
    displayName: "CBE Debit",
    canParse: (sms, sender) =>
      /Account\s+[0-9*]+\s+has\s+been\s+Debited\s+with\s+ETB/i.test(sms) &&
      (/CBE/i.test(sms) || /CBE/i.test(sender ?? "")),
    parse: (sms, fallbackIso) => {
      const m = sms.match(
        /Account\s+([0-9*]+)\s+has\s+been\s+Debited\s+with\s+ETB\s*([\d,]+(?:\.\d{1,2})?)(?:.*?on\s+(\d{2}\/\d{2}\/\d{4})\s+at\s+(\d{2}:\d{2}:\d{2}))?/i
      );
      if (!m) return null;
      const [, accountMask, amtRaw, dStr, tStr] = m;
      const principalAmount = parseMoney(amtRaw);
      const balMatch = sms.match(/Current\s+Balance\s+is\s+ETB\s*([\d,]+(?:\.\d{1,2})?)/i);
      const urlMatch = sms.match(/(https?:\/\/[^\s]*cbe\.com\.et[^\s]*)/i);
      const refNo =
        sms.match(/Ref\s+No\s+([A-Za-z0-9_-]+)/i)?.[1] ??
        extractUrlRef(urlMatch?.[1]) ??
        `CBE-DB-${Date.now()}`;
      const isAtm = /atm|withdraw|cash/i.test(sms);

      return {
        bank: "CBE",
        accountMask: accountMask.trim(),
        direction: "OUT",
        principalAmount,
        serviceCharge: 0,
        vat: 0,
        disasterRecoveryLevy: 0,
        totalDebited: principalAmount,
        counterparty: isAtm ? "CBE ATM Withdrawal" : "CBE Account Debit",
        category: isAtm ? "Cash withdrawal" : "Other",
        timestamp: parseSlashDateTime(dStr, tStr, fallbackIso),
        refNo,
        receiptUrl: urlMatch?.[1],
        balanceAfter: balMatch ? parseMoney(balMatch[1]) : undefined,
        parserId: "cbe-debit-en",
      };
    },
  },
  {
    id: "telebirr-received-en",
    bank: "telebirr",
    displayName: "telebirr Credit",
    canParse: (sms, sender) =>
      (/telebirr/i.test(sms) || /telebirr|127/i.test(sender ?? "")) &&
      /You\s+have\s+received\s+ETB\s*[\d,]+/i.test(sms),
    parse: (sms, fallbackIso) => {
      const m = sms.match(
        /You\s+have\s+received\s+ETB\s*([\d,]+(?:\.\d{1,2})?)\s+from\s+(.+?)(?:\s*\(([^)]+)\))?(?:\s+on|\.)/i
      );
      if (!m) return null;
      const [, amtRaw, partyRaw] = m;
      const principalAmount = parseMoney(amtRaw);
      const refNo =
        sms.match(/transaction\s+number\s+is\s+([A-Za-z0-9_-]+)/i)?.[1] ?? `TB-IN-${Date.now()}`;
      const balMatch = sms.match(/balance\s+is\s+ETB\s*([\d,]+(?:\.\d{1,2})?)/i);

      return {
        bank: "telebirr",
        accountMask: "telebirr Wallet",
        direction: "IN",
        principalAmount,
        serviceCharge: 0,
        vat: 0,
        disasterRecoveryLevy: 0,
        totalDebited: principalAmount,
        counterparty: partyRaw.trim(),
        category: inferCategory(`${partyRaw} ${sms}`),
        timestamp: parseTelebirrTimestamp(sms, fallbackIso),
        refNo,
        balanceAfter: balMatch ? parseMoney(balMatch[1]) : undefined,
        parserId: "telebirr-received-en",
      };
    },
  },
  {
    id: "telebirr-outgoing-en",
    bank: "telebirr",
    displayName: "telebirr Debit",
    canParse: (sms, sender) =>
      (/telebirr/i.test(sms) || /telebirr|127/i.test(sender ?? "")) &&
      /You\s+have\s+(?:transferred|paid)\s+ETB\s*[\d,]+/i.test(sms),
    parse: (sms, fallbackIso) => {
      const m = sms.match(
        /You\s+have\s+(?:transferred|paid)\s+ETB\s*([\d,]+(?:\.\d{1,2})?)\s+(?:to|for)\s+(.+?)(?:\s*\(([^)]+)\))?(?:\s+on|\.|,)/i
      );
      if (!m) return null;
      const [, amtRaw, targetRaw] = m;
      const principalAmount = parseMoney(amtRaw);
      const serviceCharge = parseMoney(
        sms.match(/service\s+(?:fee|charge)\s+(?:is|of)\s+ETB\s*([\d,]+(?:\.\d{1,2})?)/i)?.[1]
      );
      const vat = parseMoney(
        sms.match(/VAT\s*(?:\(\d+%\))?\s+(?:is|of)\s+ETB\s*([\d,]+(?:\.\d{1,2})?)/i)?.[1]
      );
      const refNo =
        sms.match(/transaction\s+number\s+is\s+([A-Za-z0-9_-]+)/i)?.[1] ?? `TB-OUT-${Date.now()}`;
      const balMatch = sms.match(/balance\s+is\s+ETB\s*([\d,]+(?:\.\d{1,2})?)/i);

      return {
        bank: "telebirr",
        accountMask: "telebirr Wallet",
        direction: "OUT",
        principalAmount,
        serviceCharge,
        vat,
        disasterRecoveryLevy: 0,
        totalDebited: Number((principalAmount + serviceCharge + vat).toFixed(2)),
        counterparty: targetRaw.trim(),
        category: inferCategory(`${targetRaw} ${sms}`),
        timestamp: parseTelebirrTimestamp(sms, fallbackIso),
        refNo,
        balanceAfter: balMatch ? parseMoney(balMatch[1]) : undefined,
        parserId: "telebirr-outgoing-en",
      };
    },
  },
  {
    id: "eth-banks-generic-en",
    bank: "BOA",
    displayName: "BOA / Awash / Dashen",
    canParse: (sms, sender) =>
      /(Abyssinia|BOA|Awash|Dashen)/i.test(`${sms} ${sender ?? ""}`) &&
      /(Credited|Debited)/i.test(sms),
    parse: (sms, fallbackIso) => {
      const bank: BankCode = /Awash/i.test(sms)
        ? "Awash"
        : /Dashen/i.test(sms)
        ? "Dashen"
        : "BOA";
      const m = sms.match(
        /Account\s+([0-9*]+).*?(Credited|Debited)\s+with\s+ETB\s*([\d,]+(?:\.\d{1,2})?)/i
      );
      if (!m) return null;
      const [, accountMask, verb, amtRaw] = m;
      const direction: TransactionDirection = /credited/i.test(verb) ? "IN" : "OUT";
      const principalAmount = parseMoney(amtRaw);
      const refNo =
        sms.match(/Ref\s*(?:No)?[:\s]+([A-Za-z0-9_-]+)/i)?.[1] ?? `${bank}-${Date.now()}`;
      const balMatch = sms.match(/Balance\s+is\s+ETB\s*([\d,]+(?:\.\d{1,2})?)/i);

      return {
        bank,
        accountMask: accountMask.trim(),
        direction,
        principalAmount,
        serviceCharge: 0,
        vat: 0,
        disasterRecoveryLevy: 0,
        totalDebited: principalAmount,
        counterparty: `${bank} ${direction === "IN" ? "Credit" : "Debit"}`,
        category: direction === "IN" ? "Other" : "Shopping",
        timestamp: fallbackIso ?? new Date().toISOString(),
        refNo,
        balanceAfter: balMatch ? parseMoney(balMatch[1]) : undefined,
        parserId: "eth-banks-generic-en",
      };
    },
  },
];

export function parseBankSms(
  smsText: string,
  options: { sender?: string; fallbackIso?: string } = {}
): { ok: boolean; transaction?: ParsedSmsTransaction; error?: string } {
  const trimmed = smsText.trim();
  if (!trimmed) return { ok: false, error: "Empty SMS text" };

  for (const plugin of SMS_PARSERS) {
    if (plugin.canParse(trimmed, options.sender)) {
      const parsed = plugin.parse(trimmed, options.fallbackIso);
      if (parsed) return { ok: true, transaction: parsed };
    }
  }
  return { ok: false, error: "Unrecognized Ethiopian bank or wallet SMS format." };
}
