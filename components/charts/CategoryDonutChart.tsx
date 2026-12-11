"use client";

import { formatEtb } from "@/lib/formatters";
import type { CategoryId } from "@/lib/types";

export function CategoryDonutChart({
  items,
  totalSpent,
  spentLabel,
  hideBalances,
}: {
  items: Array<{ category: CategoryId; amount: number; color: string }>;
  totalSpent: number;
  spentLabel: string;
  hideBalances: boolean;
}) {
  const size = 148;
  const sw = 18;
  const r = (size - sw) / 2;
  const circ = 2 * Math.PI * r;
  let offset = 0;

  return (
    <div className="relative flex items-center justify-center shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="transparent" stroke="#EEF2F0" strokeWidth={sw} />
        {items.map((item) => {
          const dash = totalSpent > 0 ? (item.amount / totalSpent) * circ : 0;
          const visible = Math.max(0, dash - (items.length > 1 ? 2.5 : 0));
          const dashOffset = -offset;
          offset += dash;
          return (
            <circle
              key={item.category}
              cx={size / 2}
              cy={size / 2}
              r={r}
              fill="transparent"
              stroke={item.color}
              strokeWidth={sw}
              strokeDasharray={`${visible} ${circ}`}
              strokeDashoffset={dashOffset}
              strokeLinecap="round"
            />
          );
        })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        <span className="text-[11px] font-medium text-gray-500">{spentLabel}</span>
        <span className="text-sm font-bold text-gray-900 mt-0.5">
          {hideBalances
            ? "ETB ••••"
            : formatEtb(totalSpent, { showDecimals: false, compact: totalSpent >= 100000 })}
        </span>
      </div>
    </div>
  );
}
