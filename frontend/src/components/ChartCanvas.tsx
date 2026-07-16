import React, { useEffect, useRef } from "react";
import {
  Chart,
  BarController,
  DoughnutController,
  BarElement,
  ArcElement,
  CategoryScale,
  LinearScale,
  Tooltip,
} from "chart.js";

Chart.register(BarController, DoughnutController, BarElement, ArcElement, CategoryScale, LinearScale, Tooltip);

export function ChartCanvas({
  type,
  height,
  config,
}: {
  type: "bar" | "doughnut";
  height: number;
  config: ConstructorParameters<typeof Chart>[1];
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const chartRef = useRef<Chart | null>(null);

  useEffect(() => {
    if (!canvasRef.current) return;
    chartRef.current?.destroy();
    chartRef.current = new Chart(canvasRef.current, config);
    return () => {
      chartRef.current?.destroy();
      chartRef.current = null;
    };
    // Depend on `config`'s identity, not a JSON.stringify of just its data:
    // `options` (e.g. the currency-symbol axis tick callback) can change
    // while `data` stays identical (an empty dataset before and after a
    // currency switch), and options.ticks.callback is a function, which
    // JSON.stringify silently drops — so stringifying options wouldn't
    // detect the change either. Callers memoize `config` with the right
    // dependencies (see DashboardPage), so identity changes exactly when
    // something the chart should redraw for has changed.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [config, type]);

  return (
    <div className="cw" style={{ height }}>
      <canvas ref={canvasRef} />
    </div>
  );
}
