import React from "react";
import { PeriodKey, Theme, TxnType } from "../types";

const PERIOD_OPTIONS: [PeriodKey, string][] = [
  ["week", "This week"],
  ["month", "This month"],
  ["3month", "Last 3 months"],
  ["all", "All time"],
];

export function FilterBar({
  period,
  onPeriod,
  bank,
  onBank,
  banks,
  type,
  onType,
  showType = true,
  themeId,
  onTheme,
  themes,
  showTheme = false,
}: {
  period: PeriodKey;
  onPeriod: (v: PeriodKey) => void;
  bank: string;
  onBank: (v: string) => void;
  banks: string[];
  type?: TxnType | "";
  onType?: (v: TxnType | "") => void;
  showType?: boolean;
  themeId?: string;
  onTheme?: (v: string) => void;
  themes?: Theme[];
  showTheme?: boolean;
}) {
  return (
    <div className="fbar">
      <select value={period} onChange={(e) => onPeriod(e.target.value as PeriodKey)}>
        {PERIOD_OPTIONS.map(([v, l]) => (
          <option key={v} value={v}>
            {l}
          </option>
        ))}
      </select>
      <select value={bank} onChange={(e) => onBank(e.target.value)}>
        <option value="All">All banks</option>
        {banks.map((b) => (
          <option key={b} value={b}>
            {b}
          </option>
        ))}
      </select>
      {showType && onType && (
        <select value={type ?? ""} onChange={(e) => onType(e.target.value as TxnType | "")}>
          <option value="">All types</option>
          <option value="income">Income</option>
          <option value="expense">Expense</option>
        </select>
      )}
      {showTheme && onTheme && themes && (
        <select value={themeId ?? "All"} onChange={(e) => onTheme(e.target.value)}>
          <option value="All">All themes</option>
          {themes.map((t) => (
            <option key={t.id} value={t.id}>
              {t.label}
            </option>
          ))}
        </select>
      )}
    </div>
  );
}
