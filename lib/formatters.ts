export function formatEtb(
  amount: number,
  options: { showDecimals?: boolean; signed?: boolean; compact?: boolean } = {}
): string {
  const { showDecimals = true, signed = false, compact = false } = options;
  const abs = Math.abs(amount);

  if (compact && abs >= 1000) {
    const k = abs / 1000;
    const prefix = signed ? (amount >= 0 ? "+" : "-") : amount < 0 ? "-" : "";
    return `${prefix}ETB ${k >= 10 ? k.toFixed(1) : k.toFixed(2)}k`;
  }

  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: showDecimals ? 2 : 0,
    maximumFractionDigits: showDecimals ? 2 : 0,
  }).format(abs);

  if (signed) {
    return `${amount > 0 ? "+" : amount < 0 ? "-" : ""}ETB ${formatted}`;
  }
  return amount < 0 ? `-ETB ${formatted}` : `ETB ${formatted}`;
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
}

export function formatRelativeSync(iso: string, now: Date, lang: "en" | "am" = "en"): string {
  const diffMs = Math.max(0, now.getTime() - new Date(iso).getTime());
  const mins = Math.floor(diffMs / 60000);
  const hours = Math.floor(mins / 60);
  const days = Math.floor(hours / 24);
  if (mins < 5) return lang === "am" ? "አሁን" : "just now";
  if (mins < 60) return lang === "am" ? `ከ${mins} ደቂቃ በፊት` : `${mins}m ago`;
  if (hours < 24) return lang === "am" ? `ከ${hours} ሰዓት በፊት` : `${hours}h ago`;
  return lang === "am" ? `ከ${days} ቀን በፊት` : `${days}d ago`;
}
