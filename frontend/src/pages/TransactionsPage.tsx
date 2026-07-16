import React, { useEffect, useState } from "react";
import { UpdateBar } from "../components/UpdateBar";
import { FilterBar } from "../components/FilterBar";
import * as transactionsApi from "../api/transactions";
import * as themesApi from "../api/themes";
import * as syncApi from "../api/sync";
import { useAuth } from "../context/AuthContext";
import { PeriodKey, Theme, Transaction, TxnType } from "../types";
import { fmtCurrency, bankColor } from "../utils/format";

export function TransactionsPage({
  lastUpdated,
  onReportUpdated,
  refreshKey,
}: {
  lastUpdated: string | null;
  onReportUpdated: () => void;
  refreshKey: number;
}) {
  const { plan } = useAuth();
  const [period, setPeriod] = useState<PeriodKey>("month");
  const [bank, setBank] = useState("All");
  const [type, setType] = useState<TxnType | "">("");
  const [themeId, setThemeId] = useState("All");
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [themes, setThemes] = useState<Theme[]>([]);
  const [editing, setEditing] = useState<{ id: string; field: "description" | "amount" } | null>(null);
  const [editValue, setEditValue] = useState("");
  const [updating, setUpdating] = useState(false);

  async function load() {
    const res = await transactionsApi.listTransactions({ period, bank, type: type || undefined, themeId });
    setTransactions(res.transactions);
  }

  useEffect(() => {
    themesApi.listThemes().then((res) => setThemes(res.themes));
  }, [refreshKey]);

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [period, bank, type, themeId, refreshKey]);

  if (!plan) return null;

  const banks = [...new Set(transactions.map((t) => t.bank))];

  async function handleUpdate() {
    setUpdating(true);
    try {
      await syncApi.updateReportNow();
      onReportUpdated();
      await load();
    } finally {
      setUpdating(false);
    }
  }

  async function addEntry() {
    await transactionsApi.createTransaction({
      date: new Date().toISOString().slice(0, 10),
      description: "New entry",
      amount: 0,
      type: "income",
      bank: banks[0] ?? "Barclays",
    });
    await load();
  }

  async function removeEntry(id: string) {
    await transactionsApi.deleteTransaction(id);
    await load();
  }

  function startEdit(txn: Transaction, field: "description" | "amount") {
    setEditing({ id: txn.id, field });
    setEditValue(field === "amount" ? String(Math.abs(Number(txn.amount))) : txn.description);
  }

  async function commitEdit(txn: Transaction) {
    if (!editing) return;
    if (editing.field === "amount") {
      const v = parseFloat(editValue);
      if (!isNaN(v)) await transactionsApi.updateTransaction(txn.id, { amount: v });
    } else {
      await transactionsApi.updateTransaction(txn.id, { description: editValue });
    }
    setEditing(null);
    await load();
  }

  return (
    <>
      <UpdateBar isPro={plan.isPro} lastUpdated={lastUpdated} updating={updating} onUpdate={handleUpdate} />
      <FilterBar
        period={period}
        onPeriod={setPeriod}
        bank={bank}
        onBank={setBank}
        banks={banks}
        type={type}
        onType={setType}
        showType
        themeId={themeId}
        onTheme={setThemeId}
        themes={themes}
        showTheme
      />

      <div className="btn-group">
        <button className="btn" onClick={addEntry}>
          + Add entry
        </button>
      </div>

      {transactions.length === 0 ? (
        <div style={{ textAlign: "center", padding: 40, color: "var(--txt2)", fontSize: 14 }}>No transactions match these filters.</div>
      ) : (
        <div style={{ overflowX: "auto" }}>
          <table>
            <thead>
              <tr>
                <th style={{ width: 90 }}>Date</th>
                <th style={{ width: 160 }}>Description</th>
                <th style={{ width: 85 }}>Amount</th>
                <th style={{ width: 110 }}>Theme</th>
                <th style={{ width: 70 }}>Bank</th>
                <th style={{ width: 64 }}>Type</th>
                <th style={{ width: 38 }} />
              </tr>
            </thead>
            <tbody>
              {transactions.map((t) => (
                <tr key={t.id}>
                  <td>{t.date.slice(0, 10)}</td>
                  <td title={t.description}>
                    {editing?.id === t.id && editing.field === "description" ? (
                      <input
                        className="ei"
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => commitEdit(t)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitEdit(t);
                          if (e.key === "Escape") setEditing(null);
                        }}
                      />
                    ) : (
                      <span className="ec" onClick={() => startEdit(t, "description")}>
                        {t.description}
                      </span>
                    )}
                  </td>
                  <td className={t.type === "income" ? "ai" : "ae"}>
                    {editing?.id === t.id && editing.field === "amount" ? (
                      <input
                        className="ei"
                        autoFocus
                        value={editValue}
                        onChange={(e) => setEditValue(e.target.value)}
                        onBlur={() => commitEdit(t)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") commitEdit(t);
                          if (e.key === "Escape") setEditing(null);
                        }}
                      />
                    ) : (
                      <span className="ec" onClick={() => startEdit(t, "amount")}>
                        {fmtCurrency(Number(t.amount), t.currency)}
                      </span>
                    )}
                  </td>
                  <td>
                    <span
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 3,
                        fontSize: 10,
                        padding: "2px 7px",
                        borderRadius: 20,
                        fontWeight: 500,
                        background: t.theme.bgColor,
                        color: t.theme.textColor,
                      }}
                    >
                      <span className="bdot" style={{ background: t.theme.color, marginRight: 2, width: 6, height: 6 }} />
                      {t.theme.label}
                    </span>
                  </td>
                  <td>
                    <span className="bdot" style={{ background: bankColor(t.bank) }} />
                    {t.bank}
                  </td>
                  <td>
                    <span className={`badge ${t.type === "income" ? "inc" : "exp"}`}>{t.type}</span>
                  </td>
                  <td>
                    <button className="btn danger" style={{ padding: "3px 7px", fontSize: 11 }} onClick={() => removeEntry(t.id)} aria-label="Delete">
                      ✕
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
