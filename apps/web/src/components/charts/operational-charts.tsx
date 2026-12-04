'use client';

import { useRouter } from 'next/navigation';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';

export interface ChartDatum {
  key: string;
  label: string;
  value: number;
  color?: string;
  href?: string;
}

export interface TrendPointDatum {
  bucket: string;
  createdCount: number;
  resolvedCount: number;
}

export interface PerformanceChartDatum {
  name: string;
  activeWorkload: number;
  overdueWorkload: number;
  resolvedCount: number;
}

const DEFAULT_PALETTE = [
  '#0F4C81',
  '#059669',
  '#D97706',
  '#DC2626',
  '#4F46E5',
  '#64748B',
  '#0EA5E9',
];

interface TooltipEntry {
  name?: string;
  value?: number | string;
  color?: string;
}

function OperationalTooltip({
  active,
  payload,
  label,
}: {
  active?: boolean;
  payload?: TooltipEntry[];
  label?: string;
}) {
  if (!active || !payload || payload.length === 0) {
    return null;
  }

  return (
    <div className="rounded-lg border border-slate-200 bg-white/95 px-3 py-2 text-xs shadow-md">
      {label ? (
        <p className="mb-1.5 font-semibold text-slate-900">{label}</p>
      ) : null}
      <div className="space-y-1">
        {payload.map((entry, idx) => (
          <div
            key={`${entry.name ?? 'series'}-${idx}`}
            className="flex items-center justify-between gap-4"
          >
            <span className="inline-flex items-center gap-1.5 text-slate-600">
              <span
                className="h-2 w-2 rounded-full"
                style={{ backgroundColor: entry.color ?? '#0F4C81' }}
              />
              {entry.name}
            </span>
            <span className="font-semibold tabular-nums text-slate-900">
              {entry.value}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}

function formatBucketLabel(bucket: string): string {
  // Compact YYYY-MM-DD -> MM-DD for cleaner X-axis ticks while keeping YYYY-MM intact
  if (/^\d{4}-\d{2}-\d{2}$/.test(bucket)) {
    return bucket.slice(5);
  }
  return bucket;
}

export function TrendAreaChart({
  points,
}: {
  points: TrendPointDatum[];
}) {
  if (points.length === 0) {
    return (
      <p className="py-12 text-center text-sm text-slate-600">
        No trend records in selected period.
      </p>
    );
  }

  return (
    <div
      role="img"
      aria-label="Created versus resolved work orders trend chart"
      className="h-64 w-full"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 400, height: 220 }}
      >
        <AreaChart
          data={points}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <defs>
            <linearGradient id="ssmCreatedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#0F4C81" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#0F4C81" stopOpacity={0.01} />
            </linearGradient>
            <linearGradient id="ssmResolvedGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#059669" stopOpacity={0.22} />
              <stop offset="95%" stopColor="#059669" stopOpacity={0.01} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="bucket"
            tickFormatter={formatBucketLabel}
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<OperationalTooltip />} />
          <Area
            type="monotone"
            dataKey="createdCount"
            name="Created"
            stroke="#0F4C81"
            strokeWidth={2}
            fill="url(#ssmCreatedGradient)"
            activeDot={{ r: 4 }}
          />
          <Area
            type="monotone"
            dataKey="resolvedCount"
            name="Resolved"
            stroke="#059669"
            strokeWidth={2}
            fill="url(#ssmResolvedGradient)"
            activeDot={{ r: 4 }}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

export function DistributionDonutChart({
  items,
  total,
  centerLabel,
  ariaLabel,
}: {
  items: ChartDatum[];
  total: number;
  centerLabel: string;
  ariaLabel: string;
}) {
  const router = useRouter();
  const nonZeroItems = items.filter((item) => item.value > 0);

  if (items.length === 0 || total === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-600">
        No records in current scope.
      </p>
    );
  }

  return (
    <div className="grid items-center gap-4 sm:grid-cols-[200px_1fr]">
      <div
        role="img"
        aria-label={ariaLabel}
        className="relative mx-auto h-48 w-48"
      >
        <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 400, height: 220 }}
      >
          <PieChart>
            <Pie
              data={nonZeroItems}
              dataKey="value"
              nameKey="label"
              cx="50%"
              cy="50%"
              innerRadius={54}
              outerRadius={78}
              paddingAngle={2}
              stroke="#FFFFFF"
              strokeWidth={2}
              onClick={(data, index) => {
                const payload = data as
                  | { payload?: ChartDatum; href?: string }
                  | undefined;
                const target =
                  payload?.payload?.href ??
                  payload?.href ??
                  nonZeroItems[index]?.href;
                if (target) {
                  router.push(target);
                }
              }}
              className="cursor-pointer outline-none"
            >
              {nonZeroItems.map((entry, idx) => (
                <Cell
                  key={entry.key}
                  fill={entry.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
                />
              ))}
            </Pie>
            <Tooltip content={<OperationalTooltip />} />
          </PieChart>
        </ResponsiveContainer>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-2xl font-bold tabular-nums text-slate-900">
            {total}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-500">
            {centerLabel}
          </span>
        </div>
      </div>

      <div className="space-y-1.5">
        {items.map((item, idx) => {
          const pct = total > 0 ? Math.round((item.value / total) * 100) : 0;
          const color =
            item.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length];
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => {
                if (item.href) {
                  router.push(item.href);
                }
              }}
              disabled={!item.href}
              className="flex w-full items-center justify-between rounded-md px-2.5 py-1.5 text-left text-xs transition-colors hover:bg-slate-50 disabled:cursor-default disabled:hover:bg-transparent"
            >
              <span className="inline-flex items-center gap-2 font-medium text-slate-800">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-xs"
                  style={{ backgroundColor: color }}
                />
                {item.label}
              </span>
              <span className="tabular-nums text-slate-600">
                <strong className="font-semibold text-slate-900">
                  {item.value}
                </strong>{' '}
                ({pct}%)
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function HorizontalBarChart({
  items,
  ariaLabel,
  heightClass = 'h-56',
}: {
  items: ChartDatum[];
  ariaLabel: string;
  heightClass?: string;
}) {
  const router = useRouter();

  if (items.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-600">
        No breakdown data available.
      </p>
    );
  }

  return (
    <div role="img" aria-label={ariaLabel} className={`${heightClass} w-full`}>
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 400, height: 220 }}
      >
        <BarChart
          data={items}
          layout="vertical"
          margin={{ top: 4, right: 20, left: 8, bottom: 4 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
          <XAxis
            type="number"
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            type="category"
            dataKey="label"
            width={110}
            tick={{ fontSize: 11, fill: '#334155' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<OperationalTooltip />} />
          <Bar
            dataKey="value"
            name="Work Orders"
            radius={[0, 4, 4, 0]}
            barSize={20}
            onClick={(data, index) => {
              const payload = data as
                | { payload?: ChartDatum; href?: string }
                | undefined;
              const target =
                payload?.payload?.href ?? payload?.href ?? items[index]?.href;
              if (target) {
                router.push(target);
              }
            }}
            className="cursor-pointer"
          >
            {items.map((entry, idx) => (
              <Cell
                key={entry.key}
                fill={entry.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function AgingBucketBarChart({
  items,
}: {
  items: ChartDatum[];
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <div
      role="img"
      aria-label="Active backlog aging buckets bar chart"
      className="h-52 w-full"
    >
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 400, height: 220 }}
      >
        <BarChart
          data={items}
          margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="label"
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<OperationalTooltip />} />
          <Bar dataKey="value" name="Active Tickets" radius={[4, 4, 0, 0]} barSize={36}>
            {items.map((entry, idx) => (
              <Cell
                key={entry.key}
                fill={entry.color ?? DEFAULT_PALETTE[idx % DEFAULT_PALETTE.length]}
              />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function PerformanceComparisonChart({
  rows,
  ariaLabel,
}: {
  rows: PerformanceChartDatum[];
  ariaLabel: string;
}) {
  if (rows.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-slate-600">
        No performance data in current scope.
      </p>
    );
  }

  return (
    <div role="img" aria-label={ariaLabel} className="h-64 w-full">
      <ResponsiveContainer
        width="100%"
        height="100%"
        initialDimension={{ width: 400, height: 220 }}
      >
        <BarChart
          data={rows.slice(0, 8)}
          margin={{ top: 10, right: 12, left: -16, bottom: 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
          <XAxis
            dataKey="name"
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={{ stroke: '#CBD5E1' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fontSize: 11, fill: '#475569' }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip content={<OperationalTooltip />} />
          <Legend
            wrapperStyle={{ fontSize: 12 }}
            iconType="square"
            iconSize={10}
          />
          <Bar
            dataKey="activeWorkload"
            name="Active"
            fill="#0F4C81"
            radius={[3, 3, 0, 0]}
          />
          <Bar
            dataKey="overdueWorkload"
            name="Overdue"
            fill="#DC2626"
            radius={[3, 3, 0, 0]}
          />
          <Bar
            dataKey="resolvedCount"
            name="Resolved"
            fill="#059669"
            radius={[3, 3, 0, 0]}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
