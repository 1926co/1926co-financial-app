import React from "react";
import { PlanStatus } from "../types";

export function PlanCards({
  plan,
  onUpgrade,
  onDowngrade,
  busy,
}: {
  plan: PlanStatus;
  onUpgrade: () => void;
  onDowngrade: () => void;
  busy: boolean;
}) {
  return (
    <div className="plan-grid">
      <div className={`plan-card${!plan.isPro ? " current" : ""}`}>
        {!plan.isPro && <span className="tpill cur">Current plan</span>}
        <div className="plan-title">Free</div>
        <div className="plan-price">
          £0 <small>/ month</small>
        </div>
        <div className="plan-feat">
          <div>
            <i className="fy">✓</i> Up to 2 email accounts
          </div>
          <div>
            <i className="fy">✓</i> Auto-parse bank notification emails
          </div>
          <div>
            <i className="fy">✓</i> All themes and filters
          </div>
          <div>
            <i className="fy">✓</i> Weekly auto-sync
          </div>
          <div>
            <i className="fy">✓</i> Manual "Update report" at any time
          </div>
          <div>
            <i className="fn">✕</i> Live tracking as emails arrive
          </div>
          <div>
            <i className="fn">✕</i> Unlimited email accounts
          </div>
          <div>
            <i className="fn">✕</i> AI insights (Phase 2)
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          <div style={{ fontSize: 12, color: "var(--txt2)", marginBottom: 4 }}>
            Free trial · {plan.trialDaysRemaining} days remaining
          </div>
          <div className="prog-bar">
            <div className="prog-fill" style={{ width: `${plan.trialPercentElapsed}%` }} />
          </div>
          <div style={{ fontSize: 11, color: "var(--txt3)" }}>
            Trial ends {new Date(plan.trialEnd).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}.
            Free tier continues afterwards with limits above.
          </div>
        </div>
      </div>

      <div className={`plan-card pro-border${plan.isPro ? " current" : ""}`}>
        {plan.isPro && <span className="tpill pro">Current plan</span>}
        <div className="plan-title" style={{ color: "#534AB7" }}>
          Pro
        </div>
        <div className="plan-price">
          £4.99 <small>/ month</small>
        </div>
        <div className="plan-feat">
          <div>
            <i className="fy">✓</i> Everything in Free
          </div>
          <div>
            <i className="fy">✓</i> Unlimited email accounts
          </div>
          <div>
            <i className="fy">✓</i> <strong>Live tracking</strong> — updates as emails arrive
          </div>
          <div>
            <i className="fy">✓</i> AI insights & spending commentary (Phase 2)
          </div>
          <div>
            <i className="fy">✓</i> Export to spreadsheet
          </div>
        </div>
        <div style={{ marginTop: 16 }}>
          {!plan.isPro ? (
            plan.trialActive ? (
              <>
                <button className="btn prim" style={{ width: "100%" }} disabled title="Available once your trial ends">
                  Upgrade to Pro
                </button>
                <div style={{ fontSize: 11, color: "var(--txt3)", marginTop: 6 }}>
                  Available from{" "}
                  {new Date(plan.trialEnd).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}, once your
                  free trial ends.
                </div>
              </>
            ) : (
              <button className="btn prim" style={{ width: "100%" }} onClick={onUpgrade} disabled={busy}>
                {busy ? "Upgrading..." : "Upgrade to Pro"}
              </button>
            )
          ) : (
            <>
              <div style={{ color: "#534AB7", fontWeight: 500 }}>✓ Active — live tracking on</div>
              <button className="btn" style={{ marginTop: 10 }} onClick={onDowngrade} disabled={busy}>
                Downgrade to Free
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
