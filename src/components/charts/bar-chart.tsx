"use client";

import {
  Bar,
  BarChart as RechartsBarChart,
  CartesianGrid,
  Cell,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { CHART_COLORS } from "@/lib/chart-colors";

const AXIS_STYLE = { fontSize: 11, fill: "oklch(0.556 0 0)" };

export type BarDatum = { label: string; value: number; color?: string };

export function RankingBarChart({
  data,
  color = CHART_COLORS.primary,
  height = 260,
}: {
  data: BarDatum[];
  color?: string;
  height?: number;
}) {
  if (data.length === 0) {
    return <EmptyChartState />;
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart data={data} layout="vertical" margin={{ left: 8, right: 16 }}>
        <CartesianGrid strokeDasharray="3 3" horizontal={false} className="stroke-border" />
        <XAxis type="number" allowDecimals={false} tick={AXIS_STYLE} />
        <YAxis type="category" dataKey="label" width={120} tick={AXIS_STYLE} />
        <Tooltip
          contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--border)" }}
        />
        <Bar dataKey="value" radius={4}>
          {data.map((entry, index) => (
            <Cell key={index} fill={entry.color ?? color} />
          ))}
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}

export function TrendBarChart({ data, height = 220 }: { data: BarDatum[]; height?: number }) {
  if (data.length === 0) {
    return <EmptyChartState />;
  }

  return (
    <ResponsiveContainer width="100%" height={height}>
      <RechartsBarChart data={data} margin={{ left: -16 }}>
        <CartesianGrid strokeDasharray="3 3" vertical={false} className="stroke-border" />
        <XAxis dataKey="label" tick={AXIS_STYLE} />
        <YAxis allowDecimals={false} tick={AXIS_STYLE} />
        <Tooltip
          contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid var(--border)" }}
        />
        <Bar dataKey="value" radius={4}>
          {data.map((entry, index) => (
            <Cell key={index} fill={entry.color ?? CHART_COLORS.primary} />
          ))}
        </Bar>
      </RechartsBarChart>
    </ResponsiveContainer>
  );
}

function EmptyChartState() {
  return (
    <p className="flex h-40 items-center justify-center text-sm text-muted-foreground">
      Sem dados suficientes ainda.
    </p>
  );
}
