import React, { useEffect, useMemo, useState } from "react";
import { UpdateBar } from "../components/UpdateBar";
import { FilterBar } from "../components/FilterBar";
import { MetricGrid } from "../components/MetricGrid";
import { ChartCanvas } from "../components/ChartCanvas";
import * as dashboardApi from "../api/dashboard";
import * as syncApi from "../api/sync";
import { useAuth } from "../context/AuthContext";
import { DashboardSummary, PeriodKey } from "../types";
import { fmtCurrency, currencySymbol } from "../utils/format";

export function DashboardPage({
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
  const [summary, setSummary] = useState<DashboardSummary | null>(null);
  const [allBanks, setAllBanks] = useState<string[]>([]);
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    dashboardApi.getDashboardSummary("all").then((res) => {
      setAllBanks(res.bankBreakdown.map((b) => b.bank));
    });
  }, [refreshKey]);

  useEffect(() => {
    dashboardApi.getDashboardSummary(period, bank).then(setSummary);
  }, [period, bank, refreshKey]);

  async function handleUpdate() {
    setUpdating(true);
    try {
      await syncApi.updateReportNow();
      onReportUpdated();
    } finally {
      setUpdating(false);
    }
  }

  const symbol = currencySymbol(summary?.homeCurrency ?? "GBP");

  const monthlyConfig = useMemo(
    () => ({
      type: "bar" as const,
      data: {
        labels: summary?.monthlySeries.map((m) => m.month) ?? [],
        datasets: [
          { label: "Income", data: summary?.monthlySeries.map((m) => m.income) ?? [], backgroundColor: "#1D9E75" },
          { label: "Expenses", data: summary?.monthlySeries.map((m) => m.expense) ?? [], backgroundColor: "#D85A30" },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: { y: { ticks: { callback: (v: number) => symbol + v.toLocaleString() } } },
      },
    }),
    [summary, symbol]
  );

  const themeDoughnutConfig = useMemo(
    () => ({
      type: "doughnut" as const,
      data: {
        labels: summary?.themeBreakdown.map((t) => t.label) ?? [],
        datasets: [{ data: summary?.themeBreakdown.map((t) => t.total) ?? [], backgroundColor: summary?.themeBreakdown.map((t) => t.color) ?? [], borderWidth: 0 }],
      },
      options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } } },
    }),
    [summary]
  );

  const themeBarConfig = useMemo(
    () => ({
      type: "bar" as const,
      data: {
        labels: summary?.themeBreakdown.map((t) => t.label) ?? [],
        datasets: [{ data: summary?.themeBreakdown.map((t) => t.total) ?? [], backgroundColor: summary?.themeBreakdown.map((t) => t.color) ?? [], borderWidth: 0, borderRadius: 3 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: "y" as const,
        plugins: { legend: { display: false } },
        scales: { x: { ticks: { callback: (v: number) => symbol + Math.abs(v).toLocaleString() } } },
      },
    }),
    [summary, symbol]
  );

  const bankBarConfig = useMemo(
    () => ({
      type: "bar" as const,
      data: {
        labels: summary?.bankBreakdown.map((b) => b.bank) ?? [],
        datasets: [{ data: summary?.bankBreakdown.map((b) => b.total) ?? [], backgroundColor: summary?.bankBreakdown.map((b) => b.color) ?? [], borderWidth: 0, borderRadius: 3 }],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: "y" as const,
        plugins: { legend: { display: false } },
        scales: { x: { ticks: { callback: (v: number) => symbol + v.toLocaleString() } } },
      },
    }),
    [summary, symbol]
  );

  if (!plan) return null;

  return (
    <>
      <UpdateBar isPro={plan.isPro} lastUpdated={lastUpdated} updating={updating} onUpdate={handleUpdate} />
      <FilterBar period={period} onPeriod={setPeriod} bank={bank} onBank={setBank} banks={allBanks} showType={false} />

      <MetricGrid
        currency={summary?.homeCurrency ?? "GBP"}
        metrics={[
          { label: "Total income", value: summary?.metrics.totalIncome ?? 0, tone: "pos" },
          { label: "Total expenses", value: summary?.metrics.totalExpenses ?? 0, tone: "neg" },
          { label: "Net balance", value: summary?.metrics.netBalance ?? 0, tone: (summary?.metrics.netBalance ?? 0) >= 0 ? "pos" : "neg" },
          { label: "Saved / invested", value: summary?.metrics.savedOrInvested ?? 0, tone: "pos" },
        ]}
      />

      <div className="two-col">
        <div>
          <p className="sec">Income vs expenses by month</p>
          <div className="leg">
            <span className="li">
              <span className="ls" style={{ background: "#1D9E75" }} />
              Income
            </span>
            <span className="li">
              <span className="ls" style={{ background: "#D85A30" }} />
              Expenses
            </span>
          </div>
          <ChartCanvas type="bar" height={180} config={monthlyConfig as any} />
        </div>
        <div>
          <p className="sec">Spending by theme</p>
          <div className="leg">
            {summary?.themeBreakdown.map((t) => (
              <span className="li" key={t.label}>
                <span className="ls" style={{ background: t.color }} />
                {t.label}
              </span>
            ))}
          </div>
          <ChartCanvas type="doughnut" height={180} config={themeDoughnutConfig as any} />
        </div>
      </div>

      <p className="sec">Theme breakdown this period</p>
      <div className="leg">
        {summary?.themeBreakdown.map((t) => (
          <span className="li" key={t.label}>
            <span className="ls" style={{ background: t.color }} />
            {t.label}: -{fmtCurrency(t.total, summary?.homeCurrency ?? "GBP")}
          </span>
        ))}
      </div>
      <ChartCanvas type="bar" height={Math.max((summary?.themeBreakdown.length ?? 0) * 36 + 60, 100)} config={themeBarConfig as any} />

      <p className="sec" style={{ marginTop: 20 }}>
        Spending by bank
      </p>
      <div className="leg">
        {summary?.bankBreakdown.map((b) => (
          <span className="li" key={b.bank}>
            <span className="ls" style={{ background: b.color }} />
            {b.bank}
          </span>
        ))}
      </div>
      <ChartCanvas type="bar" height={Math.max((summary?.bankBreakdown.length ?? 0) * 36 + 60, 80)} config={bankBarConfig as any} />
    </>
  );
}
