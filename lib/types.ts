export type BankCode = "CBE" | "telebirr" | "BOA" | "Awash" | "Dashen" | "Cash";
export type TransactionDirection = "IN" | "OUT";
export type Language = "en" | "am";

export type CategoryId =
  | "People"
  | "Food & drink"
  | "Cash withdrawal"
  | "Transfer"
  | "Shopping"
  | "Airtime & data"
  | "Utilities"
  | "Other";

export interface AccountRecord {
  id: string;
  name: string;
  bank: BankCode;
  accountMask: string;
  balance: number;
  lastSyncAt: string;
  syncSource: "SMS" | "Manual";
  color: string;
}

export interface TransactionRecord {
  id: string;
  accountId: string;
  bank: BankCode;
  accountMask: string;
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
  isOwnTransfer: boolean;
  source: "SMS" | "Manual";
}

export interface LoanRecord {
  id: string;
  provider: string;
  label: string;
  accountId: string | null;
  principalBorrowed: number;
  repaidAmount: number;
  remainingAmount: number;
  dueDate: string;
}

export interface FinancePreferences {
  language: Language;
  hideBalances: boolean;
}
