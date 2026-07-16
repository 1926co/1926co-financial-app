import React, { useEffect, useState } from "react";
import { useAuth } from "./context/AuthContext";
import { LoginPage } from "./pages/LoginPage";
import { SetupPage } from "./pages/SetupPage";
import { DashboardPage } from "./pages/DashboardPage";
import { ThemesPage } from "./pages/ThemesPage";
import { TransactionsPage } from "./pages/TransactionsPage";
import { AddFromEmailPage } from "./pages/AddFromEmailPage";
import { Tabs, TabKey } from "./components/Tabs";
import { liveStreamUrl } from "./api/sync";

export default function App() {
  const { user, plan, loading, logout } = useAuth();
  const [tab, setTab] = useState<TabKey>("setup");
  const [lastUpdated, setLastUpdated] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const bumpRefresh = () => {
    setLastUpdated(new Date().toISOString());
    setRefreshKey((k) => k + 1);
  };

  // Pro live tracking: subscribe to the SSE stream and refresh data whenever
  // the server reports new transactions landed from a linked inbox.
  useEffect(() => {
    if (!user || !plan?.isPro) return;
    const es = new EventSource(liveStreamUrl());
    es.onmessage = () => bumpRefresh();
    es.onerror = () => {
      // Let the browser's built-in EventSource reconnect logic handle transient drops.
    };
    return () => es.close();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user, plan?.isPro]);

  if (loading) return null;
  if (!user || !plan) return <LoginPage />;

  return (
    <>
      <div className="topbar">
        <div className="topbar-inner">
          <div className="logo">
            Finance<span>Track</span>
          </div>
          <Tabs active={tab} onChange={setTab} />
          <button className="btn" style={{ marginLeft: 12 }} onClick={logout}>
            Log out
          </button>
        </div>
      </div>
      <div className="shell">
        <div className="content">
          {tab === "setup" && <SetupPage lastUpdated={lastUpdated} onReportUpdated={bumpRefresh} />}
          {tab === "dashboard" && <DashboardPage lastUpdated={lastUpdated} onReportUpdated={bumpRefresh} refreshKey={refreshKey} />}
          {tab === "themes" && <ThemesPage lastUpdated={lastUpdated} onReportUpdated={bumpRefresh} refreshKey={refreshKey} />}
          {tab === "transactions" && <TransactionsPage lastUpdated={lastUpdated} onReportUpdated={bumpRefresh} refreshKey={refreshKey} />}
          {tab === "parse" && <AddFromEmailPage lastUpdated={lastUpdated} onReportUpdated={bumpRefresh} />}
        </div>
      </div>
    </>
  );
}
