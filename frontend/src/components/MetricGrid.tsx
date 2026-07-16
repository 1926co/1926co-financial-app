import React from "react";
import { fmtCurrency } from "../utils/format";

export function MetricGrid({
  metrics,
  currency,
}: {
  metrics: { label: string; value: number; tone?: "pos" | "neg" | "" }[];
  currency: string;
}) {
  return (
    <div className="metric-grid">
      {metrics.map((m) => (
        <div className="metric" key={m.label}>
          <div className="metric-label">{m.label}</div>
          <div className={`metric-value ${m.tone ?? ""}`}>
            {m.value < 0 ? "-" : ""}
            {fmtCurrency(m.value, currency)}
          </div>
        </div>
      ))}
    </div>
  );
}
