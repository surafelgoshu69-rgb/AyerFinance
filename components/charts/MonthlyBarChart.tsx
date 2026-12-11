"use client";

import { useState } from "react";
import { formatEtb } from "@/lib/formatters";

interface BarDatum {
  year: number;
  month: number;
  label: string;
  moneyIn: number;
  moneyOut: number;
}

export function MonthlyBarChart({
  data,
  hideBalances,
  inLabel,
  outLabel,
}: {
  data: BarDatum[];
  hideBalances: boolean;
  inLabel: string;
  outLabel: string;
}) {
  const [idx, setIdx] = useState(Math.max(0, data.length - 1));
  const maxVal = Math.max(1000, ...data.flatMap((d) => [d.moneyIn, d.moneyOut]));
  const selected = data[idx];

  return (
    <div>
      {selected && (
        <div className="mb-3 flex items-center justify-between rounded-xl bg-[#F7F9F8] px-3 py-2 text-xs">
          <span className="font-semibold text-gray-800">{selected.label}</span>
          <div className="flex items-center gap-3">
            <span className="text-emerald-700 font-medium">
              {inLabel}:{" "}
              {hideBalances
                ? "••••"
                : formatEtb(selected.moneyIn, { showDecimals: false, compact: true })}
            </span>
            <span className="text-amber-700 font-medium">
              {outLabel}:{" "}
              {hideBalances
                ? "••••"
                : formatEtb(selected.moneyOut, { showDecimals: false, compact: true })}
            </span>
          </div>
        </div>
      )}

      <div className="grid grid-cols-6 gap-2 items-end h-36 pt-2">
        {data.map((d, i) => {
          const inH = Math.max(4, Math.round((d.moneyIn / maxVal) * 100));
          const outH = Math.max(4, Math.round((d.moneyOut / maxVal) * 100));
          const active = i === idx;
          return (
            <button
              key={`${d.year}-${d.month}`}
              type="button"
              onClick={() => setIdx(i)}
              className={`flex flex-col items-center gap-1.5 h-full justify-end rounded-xl py-1 ${
                active ? "bg-emerald-50/70" : "hover:bg-gray-50"
              }`}
            >
              <div className="flex items-end gap-1 h-24 w-full justify-center">
                <div
                  className="w-2.5 rounded-t-md bg-gradient-to-t from-[#1B6B46] to-[#26895B]"
                  style={{ height: `${inH}%` }}
                />
                <div
                  className="w-2.5 rounded-t-md bg-amber-400"
                  style={{ height: `${outH}%` }}
                />
              </div>
              <span
                className={`text-[10px] truncate max-w-full ${
                  active ? "font-bold text-[#1B6B46]" : "font-medium text-gray-500"
                }`}
              >
                {d.label.slice(0, 6)}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
