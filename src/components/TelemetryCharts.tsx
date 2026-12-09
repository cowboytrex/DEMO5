import React, { useState } from 'react';
import { ArrowRight } from 'lucide-react';
import { TimeSeriesPoint } from '../types/telemetry';

export const RssiSparkline: React.FC<{
  values: number[];
  isMoving: boolean;
}> = ({ values, isMoving }) => {
  const w = 260;
  const h = 84;
  const padX = 28;
  const padY = 10;
  const minDbm = -80;
  const maxDbm = -30;

  const pts = values.map((v, i) => {
    const x = padX + (i / Math.max(1, values.length - 1)) * (w - padX - 8);
    const clamped = Math.max(minDbm, Math.min(maxDbm, v));
    const y = padY + ((maxDbm - clamped) / (maxDbm - minDbm)) * (h - padY * 2);
    return { x, y, v };
  });

  const pathD = pts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const strokeColor = isMoving ? '#2563eb' : '#dc2626';

  return (
    <svg
      viewBox={`0 0 ${w} ${h}`}
      className="w-full h-24 overflow-visible"
      role="img"
      aria-label="RSSI signal trend in dBm"
    >
      {[-30, -50, -70].map((tick) => {
        const ty = padY + ((maxDbm - tick) / (maxDbm - minDbm)) * (h - padY * 2);
        return (
          <g key={tick}>
            <line
              x1={padX}
              x2={w - 6}
              y1={ty}
              y2={ty}
              className="stroke-slate-200 dark:stroke-slate-800"
              strokeDasharray="3 3"
              strokeWidth={1}
            />
            <text
              x={2}
              y={ty + 3}
              className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono tabular-nums"
            >
              {tick}
            </text>
          </g>
        );
      })}
      <path
        d={pathD}
        fill="none"
        stroke={strokeColor}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {pts.map((p, idx) => (
        <circle
          key={idx}
          cx={p.x}
          cy={p.y}
          r={idx === pts.length - 1 ? 3.8 : 2.5}
          fill={strokeColor}
        />
      ))}
    </svg>
  );
};

export const EventsOverTimeChart: React.FC<{ data: TimeSeriesPoint[] }> = ({
  data,
}) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 360;
  const h = 156;
  const padL = 28;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const maxVal = Math.max(
    15,
    ...data.map((d) => Math.max(d.acceptedMoving, d.rejectedStray))
  );

  const toXY = (val: number, idx: number) => {
    const x =
      padL + (idx / Math.max(1, data.length - 1)) * (w - padL - padR);
    const y = padT + (1 - val / maxVal) * (h - padT - padB);
    return { x, y };
  };

  const accPts = data.map((d, i) => toXY(d.acceptedMoving, i));
  const rejPts = data.map((d, i) => toXY(d.rejectedStray, i));

  const accPath = accPts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');
  const rejPath = rejPts
    .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  const areaPath =
    accPts.length > 1
      ? `${accPath} L ${accPts[accPts.length - 1].x.toFixed(1)} ${h - padB} L ${accPts[0].x.toFixed(1)} ${h - padB} Z`
      : '';

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative">
      {hovered && (
        <div className="absolute top-0 right-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-mono tabular-nums shadow-sm pointer-events-none">
          <span className="text-slate-500 dark:text-slate-400 mr-2">{hovered.label}</span>
          <span className="text-emerald-600 dark:text-emerald-400 mr-2">
            +{hovered.acceptedMoving} Acc
          </span>
          <span className="text-rose-600 dark:text-rose-400">
            {hovered.rejectedStray} Rej
          </span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-40"
        role="img"
        aria-label="Accepted versus rejected crossing events over time"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[0, 5, 10, 15, 20].map((tick) => {
          if (tick > maxVal) return null;
          const ty = padT + (1 - tick / maxVal) * (h - padT - padB);
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={w - padR}
                y1={ty}
                y2={ty}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth={1}
              />
              <text
                x={2}
                y={ty + 3}
                className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono tabular-nums"
              >
                {tick}
              </text>
            </g>
          );
        })}

        {hoverIdx !== null && (
          <line
            x1={accPts[hoverIdx].x}
            x2={accPts[hoverIdx].x}
            y1={padT}
            y2={h - padB}
            className="stroke-slate-300 dark:stroke-slate-600"
            strokeDasharray="3 3"
          />
        )}

        {areaPath && <path d={areaPath} fill="rgba(22, 163, 74, 0.14)" />}
        <path d={accPath} fill="none" stroke="#16a34a" strokeWidth={2.4} />
        <path d={rejPath} fill="none" stroke="#dc2626" strokeWidth={2} strokeDasharray="4 2" />

        {accPts.map((p, i) => (
          <g key={`pt-${i}`}>
            <circle
              cx={p.x}
              cy={p.y}
              r={hoverIdx === i ? 4.5 : 3}
              fill="#16a34a"
            />
            <circle
              cx={rejPts[i].x}
              cy={rejPts[i].y}
              r={hoverIdx === i ? 4 : 2.6}
              fill="#dc2626"
            />
            <rect
              x={p.x - 18}
              y={padT}
              width={36}
              height={h - padT - padB}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
            />
          </g>
        ))}
        {data.map((d, i) => {
          if (i % 2 !== 0 && i !== data.length - 1) return null;
          const { x } = toXY(0, i);
          return (
            <text
              key={`x-ev-${i}-${d.label}`}
              x={x}
              y={h - 6}
              textAnchor="middle"
              className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono tabular-nums"
            >
              {d.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

export const SensorDropoutImpactChart: React.FC<{
  data: TimeSeriesPoint[];
}> = ({ data }) => {
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);
  const w = 360;
  const h = 156;
  const padL = 34;
  const padR = 14;
  const padT = 16;
  const padB = 26;
  const minPct = 70;
  const maxPct = 100;

  const toXY = (val: number, idx: number) => {
    const clamped = Math.max(minPct, Math.min(maxPct, val));
    const x =
      padL + (idx / Math.max(1, data.length - 1)) * (w - padL - padR);
    const y = padT + ((maxPct - clamped) / (maxPct - minPct)) * (h - padT - padB);
    return { x, y };
  };

  const makePath = (getter: (d: TimeSeriesPoint) => number) =>
    data
      .map((d, i) => {
        const p = toXY(getter(d), i);
        return `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
      })
      .join(' ');

  const hovered = hoverIdx !== null ? data[hoverIdx] : null;

  return (
    <div className="relative">
      {hovered && (
        <div className="absolute top-0 right-1 rounded-md border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 px-2.5 py-1 text-[11px] font-mono tabular-nums shadow-sm pointer-events-none">
          <span className="text-blue-600 dark:text-blue-400 mr-2">
            RF {hovered.rfidHealth}%
          </span>
          <span className="text-amber-600 dark:text-amber-400 mr-2">
            BLE {hovered.bleHealth}%
          </span>
          <span className="text-violet-600 dark:text-violet-400">
            IR {hovered.irHealth}%
          </span>
        </div>
      )}
      <svg
        viewBox={`0 0 ${w} ${h}`}
        className="w-full h-40"
        role="img"
        aria-label="Sensor dropout reliability impact"
        onMouseLeave={() => setHoverIdx(null)}
      >
        {[75, 85, 95, 100].map((tick) => {
          const ty = padT + ((maxPct - tick) / (maxPct - minPct)) * (h - padT - padB);
          return (
            <g key={tick}>
              <line
                x1={padL}
                x2={w - padR}
                y1={ty}
                y2={ty}
                className="stroke-slate-200 dark:stroke-slate-800"
                strokeWidth={1}
              />
              <text
                x={2}
                y={ty + 3}
                className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono tabular-nums"
              >
                {tick}%
              </text>
            </g>
          );
        })}
        <path d={makePath((d) => d.rfidHealth)} fill="none" stroke="#2563eb" strokeWidth={2.2} />
        <path d={makePath((d) => d.bleHealth)} fill="none" stroke="#d97706" strokeWidth={2.2} />
        <path
          d={makePath((d) => d.irHealth)}
          fill="none"
          stroke="#7c3aed"
          strokeWidth={1.8}
          strokeDasharray="4 2"
        />
        {data.map((d, i) => {
          const px = toXY(d.bleHealth, i);
          return (
            <rect
              key={`hit-${i}`}
              x={px.x - 18}
              y={padT}
              width={36}
              height={h - padT - padB}
              fill="transparent"
              className="cursor-pointer"
              onMouseEnter={() => setHoverIdx(i)}
            />
          );
        })}
        {data.map((d, i) => {
          if (i % 2 !== 0 && i !== data.length - 1) return null;
          const { x } = toXY(100, i);
          return (
            <text
              key={`x-drop-${i}-${d.label}`}
              x={x}
              y={h - 6}
              textAnchor="middle"
              className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono tabular-nums"
            >
              {d.label}
            </text>
          );
        })}
      </svg>
    </div>
  );
};

export const MetricRingGauge: React.FC<{
  valuePct: number;
  color: string;
}> = ({ valuePct, color }) => {
  const r = 20;
  const c = 2 * Math.PI * r;
  const dash = (Math.min(100, Math.max(0, valuePct)) / 100) * c;
  return (
    <svg viewBox="0 0 52 52" className="w-12 h-12 -rotate-90 shrink-0" aria-hidden="true">
      <circle
        cx="26"
        cy="26"
        r={r}
        fill="none"
        className="stroke-slate-100 dark:stroke-slate-800"
        strokeWidth="5"
      />
      <circle
        cx="26"
        cy="26"
        r={r}
        fill="none"
        stroke={color}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray={`${dash} ${c}`}
      />
    </svg>
  );
};

export const LatencyPercentileBars: React.FC<{
  infP50: number;
  infP95: number;
  infP99: number;
  e2eP50: number;
  e2eP95: number;
  e2eP99: number;
}> = ({ infP50, infP95, infP99, e2eP50, e2eP95, e2eP99 }) => {
  const rows = [
    { label: 'P50 Median', inf: infP50, e2e: e2eP50 },
    { label: 'P95 Tail', inf: infP95, e2e: e2eP95 },
    { label: 'P99 Peak', inf: infP99, e2e: e2eP99 },
  ];
  const maxMs = 110;

  return (
    <div className="space-y-3.5">
      {rows.map((r) => (
        <div key={r.label} className="space-y-1">
          <div className="flex items-center justify-between text-xs">
            <span className="font-medium text-slate-700 dark:text-slate-300">
              {r.label}
            </span>
            <span className="font-mono tabular-nums text-slate-500 dark:text-slate-400">
              Inference {r.inf} ms · End-to-End {r.e2e} ms
            </span>
          </div>
          <div className="relative h-3 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-blue-200 dark:bg-blue-900/70 transition-all duration-300"
              style={{ width: `${Math.min(100, (r.e2e / maxMs) * 100)}%` }}
            />
            <div
              className="absolute inset-y-0 left-0 rounded-full bg-blue-600 transition-all duration-300"
              style={{ width: `${Math.min(100, (r.inf / maxMs) * 100)}%` }}
            />
            {/* 100 ms Target Marker */}
            <div
              className="absolute inset-y-0 w-0.5 bg-amber-500"
              style={{ left: `${(100 / maxMs) * 100}%` }}
              title="100 ms Target"
            />
          </div>
        </div>
      ))}
    </div>
  );
};

export const AntennaSequenceDiagram: React.FC<{
  antennasHit: number[];
}> = ({ antennasHit }) => {
  const nodes = [1, 2, 3, 4];
  return (
    <div className="flex items-center justify-center gap-2 py-4">
      {nodes.map((num, idx) => {
        const active = antennasHit.includes(num);
        return (
          <React.Fragment key={num}>
            <div
              className={`w-11 h-11 rounded-lg border flex items-center justify-center font-mono text-xs font-semibold transition-colors ${
                active
                  ? 'border-blue-600 bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 shadow-sm'
                  : 'border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 text-slate-400 dark:text-slate-500'
              }`}
            >
              A{num}
            </div>
            {idx < nodes.length - 1 && (
              <ArrowRight
                className={`w-4 h-4 ${
                  active && antennasHit.includes(num + 1)
                    ? 'text-blue-600 dark:text-blue-400'
                    : 'text-slate-300 dark:text-slate-700'
                }`}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

export const EventDistributionDonut: React.FC<{
  accepted: number;
  rejected: number;
}> = ({ accepted, rejected }) => {
  const total = Math.max(1, accepted + rejected);
  const accPct = (accepted / total) * 100;
  const rejPct = (rejected / total) * 100;
  const r = 46;
  const c = 2 * Math.PI * r;
  const accDash = (accepted / total) * c;
  const rejDash = (rejected / total) * c;

  return (
    <div className="flex flex-wrap items-center justify-center gap-6">
      <div className="relative w-32 h-32">
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full -rotate-90"
          role="img"
          aria-label="Event distribution donut chart"
        >
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            className="stroke-slate-100 dark:stroke-slate-800"
            strokeWidth="16"
          />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#16a34a"
            strokeWidth="16"
            strokeDasharray={`${accDash} ${c}`}
            strokeDashoffset={0}
          />
          <circle
            cx="60"
            cy="60"
            r={r}
            fill="none"
            stroke="#dc2626"
            strokeWidth="16"
            strokeDasharray={`${rejDash} ${c}`}
            strokeDashoffset={-accDash}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-xl font-bold font-mono tabular-nums text-slate-900 dark:text-white">
            {accepted + rejected}
          </span>
          <span className="text-[11px] text-slate-500 dark:text-slate-400">
            Events
          </span>
        </div>
      </div>

      <div className="space-y-2.5 text-xs">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-emerald-600 shrink-0" />
          <span className="text-slate-600 dark:text-slate-300">
            Accepted Moving ({accepted})
          </span>
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white ml-2">
            {accPct.toFixed(1)}%
          </span>
        </div>
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-sm bg-rose-600 shrink-0" />
          <span className="text-slate-600 dark:text-slate-300">
            Rejected Stray ({rejected})
          </span>
          <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-white ml-2">
            {rejPct.toFixed(1)}%
          </span>
        </div>
      </div>
    </div>
  );
};
