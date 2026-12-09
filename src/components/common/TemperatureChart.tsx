import React, { useMemo, useState } from 'react';
import { TemperatureRecord } from '../../types/caretrack';
import { formatClinicalDate } from '../../utils/dateUtils';
import { isFeverTemperature } from '../../utils/clinicalRules';

interface TemperatureChartProps {
  records: TemperatureRecord[];
  feverThresholdC: number;
  height?: number;
}

export const TemperatureChart: React.FC<TemperatureChartProps> = ({
  records,
  feverThresholdC,
  height = 210,
}) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const sorted = useMemo(
    () => [...records].sort((a, b) => a.date.localeCompare(b.date)),
    [records]
  );

  if (sorted.length === 0) {
    return (
      <div className="flex h-44 items-center justify-center rounded-lg border border-dashed border-slate-200 bg-slate-50 text-sm text-slate-500">
        No temperature recordings available yet.
      </div>
    );
  }

  const width = 560;
  const padLeft = 46;
  const padRight = 22;
  const padTop = 20;
  const padBottom = 34;

  const temps = sorted.map((r) => r.temperatureC);
  const minVal = Math.min(35.8, ...temps, feverThresholdC - 1.2);
  const maxVal = Math.max(39.6, ...temps, feverThresholdC + 0.8);
  const range = Math.max(1, maxVal - minVal);

  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const getX = (idx: number) => {
    if (sorted.length === 1) return padLeft + plotW / 2;
    return padLeft + (idx / (sorted.length - 1)) * plotW;
  };

  const getY = (temp: number) => {
    return padTop + ((maxVal - temp) / range) * plotH;
  };

  const thresholdY = getY(feverThresholdC);
  const points = sorted.map((r, idx) => ({
    x: getX(idx),
    y: getY(r.temperatureC),
    record: r,
    isFever: isFeverTemperature(r.temperatureC, feverThresholdC),
  }));

  const polylinePath = points.map((p) => `${p.x},${p.y}`).join(' ');
  const yTicks = [36, 37, 38, 39, 40].filter((t) => t >= minVal - 0.3 && t <= maxVal + 0.3);

  return (
    <div className="relative w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="w-full h-auto overflow-visible"
        role="img"
        aria-label="Patient temperature history trend chart"
      >
        {/* Horizontal grid lines */}
        {yTicks.map((tick) => {
          const y = getY(tick);
          return (
            <g key={tick}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="#e2e8f0"
                strokeWidth="1"
              />
              <text
                x={padLeft - 8}
                y={y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px]"
              >
                {tick.toFixed(0)}°C
              </text>
            </g>
          );
        })}

        {/* Fever threshold zone & line */}
        <rect
          x={padLeft}
          y={padTop}
          width={plotW}
          height={Math.max(0, thresholdY - padTop)}
          fill="#ef4444"
          fillOpacity="0.05"
        />
        <line
          x1={padLeft}
          y1={thresholdY}
          x2={width - padRight}
          y2={thresholdY}
          stroke="#dc2626"
          strokeWidth="1.5"
          strokeDasharray="5 4"
        />
        <text
          x={width - padRight}
          y={thresholdY - 5}
          textAnchor="end"
          className="fill-red-600 text-[10px] font-semibold"
        >
          Fever Threshold ({feverThresholdC.toFixed(1)}°C)
        </text>

        {/* Trend line */}
        {points.length > 1 && (
          <polyline
            fill="none"
            stroke="#1d4ed8"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
            points={polylinePath}
          />
        )}

        {/* Data points & X-axis labels */}
        {points.map((pt, idx) => {
          const isHovered = hoveredIdx === idx;
          const shortDate = pt.record.date.slice(5); // MM-DD
          return (
            <g
              key={pt.record.id}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={isHovered ? 6.5 : 4.5}
                fill={pt.isFever ? '#dc2626' : '#0f766e'}
                stroke="#ffffff"
                strokeWidth="2"
              />
              <text
                x={pt.x}
                y={height - 10}
                textAnchor="middle"
                className="fill-slate-500 text-[10px]"
              >
                {shortDate}
              </text>
              <text
                x={pt.x}
                y={pt.y - 10}
                textAnchor="middle"
                className={`text-[10px] font-semibold ${
                  pt.isFever ? 'fill-red-700' : 'fill-slate-700'
                }`}
              >
                {pt.record.temperatureC.toFixed(1)}°
              </text>
            </g>
          );
        })}
      </svg>

      {hoveredIdx !== null && points[hoveredIdx] && (
        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-700">
          <div>
            <span className="font-semibold">
              {formatClinicalDate(points[hoveredIdx].record.date)}:
            </span>{' '}
            <span
              className={`font-bold ${
                points[hoveredIdx].isFever ? 'text-red-600' : 'text-emerald-700'
              }`}
            >
              {points[hoveredIdx].record.temperatureC.toFixed(1)}°C
            </span>{' '}
            ({points[hoveredIdx].isFever ? 'Fever' : 'Afebrile'})
          </div>
          <div className="text-slate-500">
            Recorded by {points[hoveredIdx].record.recordedBy}
            {points[hoveredIdx].record.notes ? ` · "${points[hoveredIdx].record.notes}"` : ''}
          </div>
        </div>
      )}
    </div>
  );
};
