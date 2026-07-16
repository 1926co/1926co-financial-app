import React, { useEffect, useState } from "react";
import { useAuth } from "../context/AuthContext";
import { PlanCards } from "../components/PlanCards";
import { Notice } from "../components/Notice";
import * as accountsApi from "../api/accounts";
import * as billingApi from "../api/billing";
import * as syncApi from "../api/sync";
import { ApiError } from "../api/client";
import { LinkedAccount, EmailProviderType } from "../types";
import { formatDate } from "../utils/format";
import { COUNTRIES } from "../utils/countries";

const PROVIDERS: { id: EmailProviderType; label: string; color: string }[] = [
  { id: "gmail", label: "Gmail", color: "#E24B4A" },
  { id: "outlook", label: "Outlook", color: "#185FA5" },
  { id: "yahoo", label: "Yahoo", color: "#7F77DD" },
  { id: "imap", label: "Other (IMAP)", color: "#888780" },
  { id: "mock", label: "Demo account (mock data)", color: "#1D9E75" },
];

export function SetupPage({ lastUpdated, onReportUpdated }: { lastUpdated: string | null; onReportUpdated: () => void }) {
  const { plan, user, refreshPlan, updateProfile } = useAuth();
  const [accounts, setAccounts] = useState<LinkedAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [planBusy, setPlanBusy] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [countryBusy, setCountryBusy] = useState(false);

  const [provider, setProvider] = useState<EmailProviderType>("mock");
  const [label, setLabel] = useState("");
  const [address, setAddress] = useState("");
  const [connecting, setConnecting] = useState(false);
  const [connectError, setConnectError] = useState<string | null>(null);

  async function loadAccounts() {
    const res = await accountsApi.listAccounts();
    setAccounts(res.accounts);
  }

  useEffect(() => {
    loadAccounts().finally(() => setLoading(false));
  }, []);

  if (!plan || !user) return null;

  async function handleCountryChange(code: string) {
    setCountryBusy(true);
    try {
      await updateProfile(code);
    } finally {
      setCountryBusy(false);
    }
  }

  async function handleUpgrade() {
    setPlanBusy(true);
    try {
      await billingApi.upgrade();
      await refreshPlan();
    } finally {
      setPlanBusy(false);
    }
  }

  async function handleDowngrade() {
    setPlanBusy(true);
    try {
      await billingApi.downgrade();
      await refreshPlan();
    } finally {
      setPlanBusy(false);
    }
  }

  async function handleUpdateNow() {
    setUpdating(true);
    try {
      await syncApi.updateReportNow();
      onReportUpdated();
      await loadAccounts();
    } finally {
      setUpdating(false);
    }
  }

  async function handleConnect() {
    setConnectError(null);
    if (!address.trim()) {
      setConnectError("Enter an email address");
      return;
    }
    setConnecting(true);
    try {
      await accountsApi.createAccount({ provider, label: label.trim() || address.trim(), address: address.trim() });
      setLabel("");
      setAddress("");
      await loadAccounts();
      onReportUpdated();
    } catch (err) {
      setConnectError(err instanceof ApiError ? err.message : "Could not connect account");
    } finally {
      setConnecting(false);
    }
  }

  async function handleRemove(id: string) {
    await accountsApi.removeAccount(id);
    await loadAccounts();
  }

  const atLimit = plan.limits.maxLinkedAccounts !== null && accounts.length >= plan.limits.maxLinkedAccounts;

  return (
    <>
      <p className="sec">Your plan</p>
      <PlanCards plan={plan} onUpgrade={handleUpgrade} onDowngrade={handleDowngrade} busy={planBusy} />

      <div className="div" />
      <p className="sec">Region & currency</p>
      <div className="card">
        <p style={{ fontSize: 13, color: "var(--txt2)", marginBottom: 10, lineHeight: 1.6 }}>
          Your dashboard totals convert every transaction into this currency, regardless of which bank or currency
          sent the original notification.
        </p>
        <select
          className="field"
          style={{ maxWidth: 260 }}
          value={user.country}
          disabled={countryBusy}
          onChange={(e) => handleCountryChange(e.target.value)}
        >
          {COUNTRIES.map((c) => (
            <option key={c.code} value={c.code}>
              {c.label} ({c.currency})
            </option>
          ))}
        </select>
      </div>

      <div className="div" />
      <p className="sec">Report updates</p>
      <div className="card">
        {plan.isPro ? (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <span className="sdot" style={{ background: "var(--green)" }} />
              <strong>Live tracking active</strong>
              <span className="tpill pro" style={{ position: "static" }}>
                Pro
              </span>
            </div>
            <p style={{ fontSize: 13, color: "var(--txt2)", lineHeight: 1.6 }}>
              Report updates automatically as bank notification emails arrive in your linked inboxes. No manual
              action needed.
            </p>
            <p style={{ fontSize: 12, color: "var(--txt3)", marginTop: 8 }}>
              Last updated: {lastUpdated ? formatDate(lastUpdated) : "never"}
            </p>
          </>
        ) : (
          <>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
              <span className="sdot" style={{ background: "var(--amber)" }} />
              <strong>Weekly sync</strong>
              <span className="tpill free" style={{ position: "static" }}>
                Free
              </span>
            </div>
            <p style={{ fontSize: 13, color: "var(--txt2)", lineHeight: 1.6 }}>
              Your linked inboxes are scanned once per week. You can also trigger a manual update at any time — this
              immediately re-scans for new bank notification emails and refreshes your report.
            </p>
            <p style={{ fontSize: 12, color: "var(--txt3)", marginTop: 6 }}>
              Last updated: {lastUpdated ? formatDate(lastUpdated) : "never"}
            </p>
            <button className="btn prim" style={{ marginTop: 14 }} onClick={handleUpdateNow} disabled={updating}>
              {updating ? "Scanning inboxes..." : "↻ Update report now"}
            </button>
          </>
        )}
      </div>

      <div className="div" />
      <p className="sec">Linked email accounts</p>
      <Notice type="info">
        <strong>Read-only access only.</strong> This app scans your inbox for bank notification emails. It cannot
        send, delete, move, or modify any messages. Only notification emails from recognised banks are read —
        nothing else is accessed or stored.
      </Notice>

      {atLimit && (
        <Notice type="warn">
          ⚠ Free plan supports up to {plan.limits.maxLinkedAccounts} linked accounts.{" "}
          <button
            onClick={handleUpgrade}
            style={{ background: "none", border: "none", color: "inherit", textDecoration: "underline", cursor: "pointer", padding: 0 }}
          >
            Upgrade to Pro
          </button>{" "}
          to add more.
        </Notice>
      )}

      <div className="card" style={{ padding: "0 20px" }}>
        {!loading && accounts.length === 0 && (
          <p style={{ fontSize: 13, color: "var(--txt2)", padding: "1rem 0", textAlign: "center" }}>
            No email accounts linked yet.
          </p>
        )}
        {accounts.map((acc) => {
          const init = acc.label
            .split(" ")
            .map((w) => w[0])
            .join("")
            .slice(0, 2)
            .toUpperCase();
          return (
            <div className="email-row" key={acc.id}>
              <div className="email-avatar" style={{ background: acc.color + "22", color: acc.color }}>
                {init}
              </div>
              <div className="email-info">
                <div className="email-name">{acc.label}</div>
                <div className="email-addr">{acc.address}</div>
                <div className="email-meta">
                  Synced {acc.lastSyncedAt ? formatDate(acc.lastSyncedAt) : "never"} ·{" "}
                  <span style={{ color: acc.status === "connected" ? "var(--green)" : "#c0392b" }}>
                    {acc.status === "connected" ? "Connected" : acc.status === "error" ? "Error" : "Disconnected"}
                  </span>
                </div>
              </div>
              <button className="btn danger" style={{ padding: "5px 10px", fontSize: 12 }} onClick={() => handleRemove(acc.id)}>
                ✕
              </button>
            </div>
          );
        })}
      </div>

      <div className="div" />
      <p className="sec">Add email account</p>
      {atLimit ? (
        <div className="card">
          <Notice type="lock">
            Free plan limit reached ({plan.limits.maxLinkedAccounts} accounts).{" "}
            <button
              onClick={handleUpgrade}
              style={{ background: "none", border: "none", color: "inherit", textDecoration: "underline", cursor: "pointer", padding: 0 }}
            >
              Upgrade to Pro
            </button>{" "}
            to connect more.
          </Notice>
        </div>
      ) : (
        <div className="card">
          <div className="prov-btns">
            {PROVIDERS.map((p) => (
              <button key={p.id} className={`prov-btn${provider === p.id ? " on" : ""}`} onClick={() => setProvider(p.id)}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="form-grid">
            <input className="field" placeholder="Label, e.g. Personal Gmail" value={label} onChange={(e) => setLabel(e.target.value)} />
            <input className="field" placeholder="Email address" type="email" value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
          {connectError && <div className="auth-error">{connectError}</div>}
          <button className="btn prim" onClick={handleConnect} disabled={connecting}>
            {connecting ? "Connecting..." : "Connect account"}
          </button>
          <Notice type="info">
            Connecting grants <strong>read-only</strong> permission via OAuth. We only access emails from recognised
            bank senders. Other emails are never read, stored, or processed.{" "}
            {provider !== "mock" && (
              <>
                Real {PROVIDERS.find((p) => p.id === provider)?.label} sync isn't wired up with live credentials in
                this environment yet — pick "Demo account" to see the full flow with sample data, or see the
                README for what's needed to connect a real inbox.
              </>
            )}
          </Notice>
        </div>
      )}
    </>
  );
}
