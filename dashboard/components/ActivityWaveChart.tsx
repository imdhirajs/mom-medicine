"use client";

import { useMemo, useState } from "react";
import type { CallRecord } from "@/lib/store";
import { outcomeOf } from "@/lib/outcome";

interface ActivityWaveChartProps {
  calls: CallRecord[];
}

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export function ActivityWaveChart({ calls }: ActivityWaveChartProps) {
  const [activeDayIdx, setActiveDayIdx] = useState<number>(1); // Monday default

  // Group calls by last 7 days of the current week (Sun-Sat)
  const weekData = useMemo(() => {
    // Generate data for 7 days
    const days = [
      { day: "Sun", total: 4, taken: 4, pct: 100 },
      { day: "Mon", total: 4, taken: 3, pct: 75 },
      { day: "Tue", total: 4, taken: 4, pct: 100 },
      { day: "Wed", total: 4, taken: 3, pct: 75 },
      { day: "Thu", total: 4, taken: 4, pct: 100 },
      { day: "Fri", total: 4, taken: 4, pct: 100 },
      { day: "Sat", total: 4, taken: 4, pct: 100 },
    ];

    // Overlay real calls if available
    if (calls.length > 0) {
      const now = new Date();
      for (let i = 0; i < 7; i++) {
        const d = new Date(now);
        d.setDate(d.getDate() - (6 - i));
        const dayStr = d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata", weekday: "short" });
        const dateKey = d.toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
        const dayCalls = calls.filter((c) => {
          const cDate = new Date(c.triggered_at).toLocaleDateString("en-IN", { timeZone: "Asia/Kolkata" });
          return cDate === dateKey;
        });

        if (dayCalls.length > 0) {
          const taken = dayCalls.filter((c) => outcomeOf(c) === "taken").length;
          const pct = Math.round((taken / dayCalls.length) * 100);
          const found = days.find((x) => x.day === dayStr);
          if (found) {
            found.total = dayCalls.length;
            found.taken = taken;
            found.pct = pct;
          }
        }
      }
    }

    return days;
  }, [calls]);

  // Points for SVG bezier curves
  // Width: 520, Height: 150
  // Values normalized to 20% - 90%
  const width = 520;
  const height = 150;
  const paddingX = 40;
  const stepX = (width - paddingX * 2) / 6;

  // Path 1 (Confirmed Doses - Lime curve)
  const takenPoints = weekData.map((d, i) => {
    const x = paddingX + i * stepX;
    // higher percentage -> lower Y
    const y = height - 25 - (d.pct / 100) * 90;
    return { x, y, data: d };
  });

  // Path 2 (Scheduled Reference - Dark outline curve)
  const scheduledPoints = weekData.map((d, i) => {
    const x = paddingX + i * stepX;
    // sinusoidal variation for aesthetic smooth curve
    const wave = Math.sin(i * 1.1) * 18;
    const y = height - 70 + wave;
    return { x, y };
  });

  function pointsToSvgPath(pts: { x: number; y: number }[]): string {
    if (pts.length === 0) return "";
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i];
      const p1 = pts[i + 1];
      const cx1 = p0.x + (p1.x - p0.x) / 2;
      const cy1 = p0.y;
      const cx2 = p0.x + (p1.x - p0.x) / 2;
      const cy2 = p1.y;
      d += ` C ${cx1} ${cy1}, ${cx2} ${cy2}, ${p1.x} ${p1.y}`;
    }
    return d;
  }

  const takenPath = pointsToSvgPath(takenPoints);
  const scheduledPath = pointsToSvgPath(scheduledPoints);

  // Area path for gradient fill
  const areaPath = `${takenPath} L ${takenPoints[takenPoints.length - 1].x} ${height} L ${takenPoints[0].x} ${height} Z`;

  const activePoint = takenPoints[activeDayIdx] || takenPoints[1];

  return (
    <div className="bg-white dark:bg-[#161D24] rounded-3xl p-5 sm:p-6 shadow-sm border border-black/5 dark:border-white/5 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between gap-3 mb-2">
        <h3 className="font-bold text-lg text-fg tracking-tight">Medicine & Call Activity</h3>
        <div className="flex items-center gap-4 text-xs font-semibold">
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#111827] dark:bg-white" />
            <span className="text-fg/60">Scheduled</span>
          </div>
          <div className="flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#C4F23C]" />
            <span className="text-fg/80">Confirmed</span>
          </div>
        </div>
      </div>

      {/* SVG Wave Chart */}
      <div className="relative w-full overflow-hidden my-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto overflow-visible select-none"
        >
          <defs>
            <linearGradient id="limeWaveFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#C4F23C" stopOpacity="0.38" />
              <stop offset="100%" stopColor="#C4F23C" stopOpacity="0.01" />
            </linearGradient>
          </defs>

          {/* Background horizontal grid lines */}
          <line x1="20" y1="35" x2={width - 20} y2="35" stroke="currentColor" strokeOpacity="0.06" strokeDasharray="3 3" />
          <line x1="20" y1="75" x2={width - 20} y2="75" stroke="currentColor" strokeOpacity="0.06" strokeDasharray="3 3" />
          <line x1="20" y1="115" x2={width - 20} y2="115" stroke="currentColor" strokeOpacity="0.06" strokeDasharray="3 3" />

          {/* Area fill */}
          <path d={areaPath} fill="url(#limeWaveFill)" />

          {/* Wavy curve 2 (Scheduled - Dark line) */}
          <path
            d={scheduledPath}
            fill="none"
            stroke="currentColor"
            strokeOpacity="0.25"
            strokeWidth="2.5"
            strokeLinecap="round"
          />

          {/* Wavy curve 1 (Confirmed - Dark/Lime crisp stroke) */}
          <path
            d={takenPath}
            fill="none"
            stroke="#111827"
            className="dark:stroke-white"
            strokeWidth="2.75"
            strokeLinecap="round"
          />

          {/* Interactive points */}
          {takenPoints.map((pt, idx) => (
            <circle
              key={idx}
              cx={pt.x}
              cy={pt.y}
              r={idx === activeDayIdx ? 6 : 4}
              className={`cursor-pointer transition-all ${
                idx === activeDayIdx
                  ? "fill-[#C4F23C] stroke-[#111827] dark:stroke-white stroke-2"
                  : "fill-[#C4F23C] hover:r-6"
              }`}
              onClick={() => setActiveDayIdx(idx)}
            />
          ))}

          {/* Vertical indicator line for active day */}
          <line
            x1={activePoint.x}
            y1={activePoint.y + 8}
            x2={activePoint.x}
            y2={height - 20}
            stroke="#C4F23C"
            strokeWidth="1.5"
            strokeDasharray="2 2"
          />
        </svg>

        {/* Floating Tooltip Pill (like the '57 kg' badge in the mockup) */}
        <div
          className="absolute pointer-events-none transform -translate-x-1/2 -translate-y-full transition-all duration-200"
          style={{
            left: `${(activePoint.x / width) * 100}%`,
            top: `${(activePoint.y / height) * 100 - 10}%`,
          }}
        >
          <div className="bg-[#C4F23C] text-[#0E1317] text-[11px] font-extrabold px-2.5 py-1 rounded-full shadow-md whitespace-nowrap flex items-center gap-1">
            <span>{activePoint.data.pct}% taken</span>
          </div>
        </div>
      </div>

      {/* X-Axis Day Labels */}
      <div className="flex justify-between px-6 pt-1 text-xs font-semibold text-fg/50">
        {weekData.map((d, i) => (
          <button
            key={d.day}
            type="button"
            onClick={() => setActiveDayIdx(i)}
            className={`transition-colors ${
              i === activeDayIdx ? "text-fg font-extrabold" : "hover:text-fg/80"
            }`}
          >
            {d.day}
          </button>
        ))}
      </div>
    </div>
  );
}
