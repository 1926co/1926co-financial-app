import React from "react";
import { formatDate } from "../utils/format";

export function UpdateBar({
  isPro,
  lastUpdated,
  updating,
  onUpdate,
}: {
  isPro: boolean;
  lastUpdated: string | null;
  updating: boolean;
  onUpdate: () => void;
}) {
  const lu = lastUpdated ? formatDate(lastUpdated) : "never";
  return (
    <div className="update-bar">
      {isPro ? (
        <>
          <span className="sdot" style={{ background: "var(--green)" }} />
          <strong>Live tracking active</strong>
          <span style={{ fontSize: 12, color: "var(--txt2)" }}>Last updated {lu}</span>
        </>
      ) : (
        <>
          <span className="sdot" style={{ background: "var(--amber)" }} />
          <span style={{ fontSize: 13, color: "var(--txt2)", flex: 1 }}>Last updated {lu} · Weekly sync</span>
          <button className="btn" style={{ fontSize: 12, padding: "5px 12px" }} onClick={onUpdate} disabled={updating}>
            {updating ? "Scanning..." : "↻ Update report"}
          </button>
        </>
      )}
    </div>
  );
}
