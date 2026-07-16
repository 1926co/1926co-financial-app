import React from "react";

export type TabKey = "setup" | "dashboard" | "themes" | "transactions" | "parse";

const TABS: [TabKey, string][] = [
  ["setup", "⚙ Setup"],
  ["dashboard", "Dashboard"],
  ["themes", "Themes"],
  ["transactions", "Transactions"],
  ["parse", "Add from email"],
];

export function Tabs({ active, onChange }: { active: TabKey; onChange: (tab: TabKey) => void }) {
  return (
    <div className="tabs">
      {TABS.map(([key, label]) => (
        <button key={key} className={`tab${active === key ? " active" : ""}`} onClick={() => onChange(key)}>
          {label}
        </button>
      ))}
    </div>
  );
}
