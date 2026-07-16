import React, { useEffect, useState } from "react";
import { UpdateBar } from "../components/UpdateBar";
import { FilterBar } from "../components/FilterBar";
import * as themesApi from "../api/themes";
import * as transactionsApi from "../api/transactions";
import * as syncApi from "../api/sync";
import { useAuth } from "../context/AuthContext";
import { PeriodKey, Theme, Transaction } from "../types";
import { fmtCurrency, toHomeCurrency, bankColor } from "../utils/format";

export function ThemesPage({
  lastUpdated,
  onReportUpdated,
  refreshKey,
}: {
  lastUpdated: string | null;
  onReportUpdated: () => void;
  refreshKey: number;
}) {
  const { plan, user } = useAuth();
  const [period, setPeriod] = useState<PeriodKey>("month");
  const [bank, setBank] = useState("All");
  const [themes, setThemes] = useState<Theme[]>([]);
  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [expanded, setExpanded] = useState<Record<string, boolean>>({});
  const [newThemeName, setNewThemeName] = useState("");
  const [updating, setUpdating] = useState(false);

  async function loadThemes() {
    const res = await themesApi.listThemes();
    setThemes(res.themes);
  }
  async function loadTransactions() {
    const res = await transactionsApi.listTransactions({ period, bank });
    setTransactions(res.transactions);
  }

  useEffect(() => {
    loadThemes();
  }, [refreshKey]);
  useEffect(() => {
    loadTransactions();
  }, [period, bank, refreshKey]);

  if (!plan || !user) return null;

  const banks = [...new Set(transactions.map((t) => t.bank))];

  async function handleUpdate() {
    setUpdating(true);
    try {
      await syncApi.updateReportNow();
      onReportUpdated();
      await loadTransactions();
    } finally {
      setUpdating(false);
    }
  }

  async function addTheme() {
    if (!newThemeName.trim()) return;
    await themesApi.createTheme(newThemeName.trim());
    setNewThemeName("");
    await loadThemes();
  }

  async function reassignAll() {
    await themesApi.reassignAll();
    await loadTransactions();
  }

  async function addKeyword(theme: Theme, kw: string) {
    if (!kw || theme.keywords.includes(kw)) return;
    await themesApi.updateTheme(theme.id, { keywords: [...theme.keywords, kw] });
    await Promise.all([loadThemes(), loadTransactions()]);
  }

  async function removeKeyword(theme: Theme, kw: string) {
    await themesApi.updateTheme(theme.id, { keywords: theme.keywords.filter((k) => k !== kw) });
    await Promise.all([loadThemes(), loadTransactions()]);
  }

  async function deleteTheme(theme: Theme) {
    if (!confirm(`Delete "${theme.label}"?`)) return;
    await themesApi.deleteTheme(theme.id);
    await Promise.all([loadThemes(), loadTransactions()]);
  }

  async function reassignOne(txnId: string, themeId: string) {
    await transactionsApi.updateTransaction(txnId, { themeId });
    await loadTransactions();
  }

  return (
    <>
      <UpdateBar isPro={plan.isPro} lastUpdated={lastUpdated} updating={updating} onUpdate={handleUpdate} />

      <p style={{ fontSize: 13, color: "var(--txt2)", marginBottom: 16, lineHeight: 1.6 }}>
        Transactions are auto-tagged by matching keywords in their description. Expand a theme to edit its keywords,
        view matched transactions, or manually reassign individual entries.
      </p>

      <div className="btn-group">
        <input
          className="field"
          placeholder="New theme name..."
          style={{ maxWidth: 240 }}
          value={newThemeName}
          onChange={(e) => setNewThemeName(e.target.value)}
        />
        <button className="btn prim" onClick={addTheme}>
          + Add theme
        </button>
        <button className="btn" onClick={reassignAll}>
          ↺ Re-assign all transactions
        </button>
      </div>

      <FilterBar period={period} onPeriod={setPeriod} bank={bank} onBank={setBank} banks={banks} showType={false} />

      {themes.map((theme) => {
        const themeTxns = transactions.filter((t) => t.themeId === theme.id);
        // Transactions can arrive in different currencies (PRD 6.5) — convert each to
        // the user's home currency before summing so totals aren't a mix of £/$/₦.
        const total = themeTxns.reduce((s, t) => s + Math.abs(toHomeCurrency(Number(t.amount), t.currency, user.homeCurrency)), 0);
        const isOpen = !!expanded[theme.id];

        return (
          <div className="theme-group" key={theme.id}>
            <div className="theme-header" onClick={() => setExpanded((e) => ({ ...e, [theme.id]: !e[theme.id] }))}>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 4,
                    fontSize: 12,
                    padding: "3px 10px",
                    borderRadius: 20,
                    fontWeight: 500,
                    background: theme.bgColor,
                    color: theme.textColor,
                  }}
                >
                  <span className="bdot" style={{ background: theme.color, marginRight: 3 }} />
                  {theme.label}
                </span>
                <span style={{ fontSize: 12, color: "var(--txt2)" }}>
                  {themeTxns.length} transaction{themeTxns.length !== 1 ? "s" : ""}
                </span>
              </div>
              <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>{total > 0 ? "-" + fmtCurrency(total, user.homeCurrency) : "—"}</span>
                <span style={{ fontSize: 11, color: "var(--txt2)" }}>{isOpen ? "▲" : "▼"}</span>
              </div>
            </div>

            {isOpen && (
              <div className="theme-body">
                <div className="theme-edit">
                  <p style={{ fontSize: 11, fontWeight: 600, color: "var(--txt2)", textTransform: "uppercase", letterSpacing: ".04em", marginBottom: 8 }}>
                    Keywords — transactions matching any of these are auto-tagged to this theme
                  </p>
                  <div className="tag-list">
                    {theme.keywords.map((kw) => (
                      <span className="tag" key={kw}>
                        {kw}
                        <button className="tag-del" onClick={() => removeKeyword(theme, kw)} aria-label="Remove keyword">
                          ×
                        </button>
                      </span>
                    ))}
                    <span className="tag" style={{ cursor: "text" }}>
                      <input
                        className="kw-input"
                        placeholder="+ keyword"
                        onKeyDown={(e) => {
                          if (e.key === "Enter" || e.key === ",") {
                            const v = e.currentTarget.value.trim().replace(/,$/, "");
                            if (v) {
                              addKeyword(theme, v);
                              e.currentTarget.value = "";
                            }
                            e.preventDefault();
                          }
                        }}
                      />
                    </span>
                  </div>
                </div>

                {!(theme.isSystem && theme.label === "Other") && (
                  <button className="btn danger" style={{ marginTop: 10, fontSize: 12 }} onClick={() => deleteTheme(theme)}>
                    Delete theme
                  </button>
                )}

                {themeTxns.length > 0 ? (
                  <table style={{ marginTop: 12 }}>
                    <thead>
                      <tr>
                        <th style={{ width: 90 }}>Date</th>
                        <th>Description</th>
                        <th style={{ width: 90 }}>Amount</th>
                        <th style={{ width: 70 }}>Bank</th>
                        <th style={{ width: 110 }}>Reassign</th>
                      </tr>
                    </thead>
                    <tbody>
                      {themeTxns.slice(0, 8).map((t) => (
                        <tr key={t.id}>
                          <td>{t.date.slice(0, 10)}</td>
                          <td title={t.description}>{t.description}</td>
                          <td className={t.type === "income" ? "ai" : "ae"}>{fmtCurrency(Number(t.amount), t.currency)}</td>
                          <td>
                            <span className="bdot" style={{ background: bankColor(t.bank) }} />
                            {t.bank}
                          </td>
                          <td>
                            <select
                              style={{ fontSize: 11, padding: "2px 4px", borderRadius: 4, border: "0.5px solid var(--border)", width: "100%" }}
                              value={t.themeId}
                              onChange={(e) => reassignOne(t.id, e.target.value)}
                            >
                              {themes.map((th) => (
                                <option key={th.id} value={th.id}>
                                  {th.label}
                                </option>
                              ))}
                            </select>
                          </td>
                        </tr>
                      ))}
                      {themeTxns.length > 8 && (
                        <tr>
                          <td colSpan={5} style={{ textAlign: "center", fontSize: 12, color: "var(--txt2)", padding: 8 }}>
                            +{themeTxns.length - 8} more — see Transactions tab
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                ) : (
                  <p style={{ fontSize: 13, color: "var(--txt2)", padding: "8px 0" }}>No transactions match this theme in the selected period.</p>
                )}
              </div>
            )}
          </div>
        );
      })}
    </>
  );
}
