import React, { useState } from "react";
import { UpdateBar } from "../components/UpdateBar";
import * as syncApi from "../api/sync";
import { useAuth } from "../context/AuthContext";
import { ApiError } from "../api/client";
import { fmtCurrency } from "../utils/format";

const SAMPLE_FORMATS = [
  'Barclays: "A payment of £350.00 has been made to Barclaycard on 21 Jun 2026"',
  'Monzo: "You just spent £34.50 at Uber Eats — balance now £890.11"',
  'Wise: "You received £850.00 from a client. It\'s in your GBP balance."',
  'UBA: "Credit Alert: NGN 150,000.00 credited to account 0012345678. Desc: Salary"',
  'GTBank: "Debit Alert: NGN 5,000.00 debited. Desc: Airtime purchase"',
];

export function AddFromEmailPage({
  lastUpdated,
  onReportUpdated,
}: {
  lastUpdated: string | null;
  onReportUpdated: () => void;
}) {
  const { plan } = useAuth();
  const [text, setText] = useState("");
  const [result, setResult] = useState<
    { desc: string; amount: number; currency: string; date: string; bank: string; theme: string; bg: string; tc: string } | null
  >(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [updating, setUpdating] = useState(false);

  async function handleUpdate() {
    setUpdating(true);
    try {
      await syncApi.updateReportNow();
      onReportUpdated();
    } finally {
      setUpdating(false);
    }
  }

  async function handleParse() {
    setError(null);
    setResult(null);
    if (!text.trim()) {
      setError("Paste an email first.");
      return;
    }
    setBusy(true);
    try {
      const res = await syncApi.parseEmailText(text);
      const txn = res.transaction;
      setResult({
        desc: txn.description,
        amount: Number(txn.amount),
        currency: txn.currency,
        date: txn.date.slice(0, 10),
        bank: txn.bank,
        theme: txn.theme.label,
        bg: txn.theme.bgColor,
        tc: txn.theme.textColor,
      });
      onReportUpdated();
      setTimeout(() => setText(""), 800);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not parse this email.");
    } finally {
      setBusy(false);
    }
  }

  if (!plan) return null;

  return (
    <>
      <UpdateBar isPro={plan.isPro} lastUpdated={lastUpdated} updating={updating} onUpdate={handleUpdate} />

      <p style={{ fontSize: 13, color: "var(--txt2)", marginBottom: 14, lineHeight: 1.6 }}>
        Paste text from a bank notification email. The tracker extracts the amount, date, bank, and description —
        then auto-assigns a theme based on keyword matching.
      </p>

      <div className="parse-area">
        <textarea
          placeholder={
            'Paste bank notification email text here...\n\nExample:\n"A payment of £280.00 has been made from your account for Car loan repayment on 19 Jun 2026."'
          }
          value={text}
          onChange={(e) => setText(e.target.value)}
        />
      </div>

      {error && <p style={{ color: "#c0392b", fontSize: 13, marginBottom: 10 }}>{error}</p>}

      {result && (
        <div style={{ background: "#e8f8f0", borderRadius: 8, padding: "12px 16px", fontSize: 13, color: "#085041", marginBottom: 10 }}>
          ✓ Added: <strong>{result.desc}</strong> — {fmtCurrency(result.amount, result.currency)} on {result.date} · {result.bank} ·{" "}
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 3,
              fontSize: 11,
              padding: "2px 8px",
              borderRadius: 20,
              fontWeight: 500,
              background: result.bg,
              color: result.tc,
            }}
          >
            {result.theme}
          </span>
        </div>
      )}

      <div className="btn-group">
        <button className="btn prim" onClick={handleParse} disabled={busy}>
          {busy ? "Parsing..." : "Parse & add"}
        </button>
        <button
          className="btn"
          onClick={() => {
            setText("");
            setResult(null);
            setError(null);
          }}
        >
          Clear
        </button>
      </div>

      <p className="sec" style={{ marginTop: 24 }}>
        Recognised email formats
      </p>
      {SAMPLE_FORMATS.map((f) => (
        <p key={f} style={{ fontSize: 12, color: "var(--txt2)", marginBottom: 6, fontFamily: "monospace", background: "var(--bg2)", padding: "8px 12px", borderRadius: 6 }}>
          {f}
        </p>
      ))}
    </>
  );
}
