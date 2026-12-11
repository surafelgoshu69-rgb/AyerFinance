"use client";

import { useFinance } from "@/context/FinanceContext";
import { formatEtb } from "@/lib/formatters";

export function PrivacyAmount({
  amount,
  signed = false,
  showDecimals = true,
  compact = false,
  className = "",
}: {
  amount: number;
  signed?: boolean;
  showDecimals?: boolean;
  compact?: boolean;
  className?: string;
}) {
  const { preferences } = useFinance();
  if (preferences.hideBalances) return <span className={className}>ETB ••••</span>;
  return <span className={className}>{formatEtb(amount, { signed, showDecimals, compact })}</span>;
}
