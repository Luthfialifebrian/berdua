"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { formatCompactCurrency, formatCurrency } from "@/lib/format";

export interface MonthlyCashflowPoint {
  month: string;
  label: string;
  income: number;
  expense: number;
}

interface CashflowChartProps {
  data: MonthlyCashflowPoint[];
}

export function CashflowChart({ data }: CashflowChartProps) {
  const hasAnyValue = data.some((d) => d.income > 0 || d.expense > 0);

  return (
    <section className="card p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-brand-navy">Cashflow</h2>
          <p className="text-xs text-slate-400">
            Last 6 months · transfers excluded
          </p>
        </div>
        <div className="flex items-center gap-4 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-brand-primary" />
            Income
          </span>
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-sm bg-brand-navy" />
            Expense
          </span>
        </div>
      </div>

      {!hasAnyValue ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-surface-border bg-surface-muted/50 px-4 text-center text-sm text-slate-400">
          Record your first income or expense to see monthly cashflow.
        </div>
      ) : (
        <div className="h-60 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={data}
              margin={{ top: 8, right: 4, left: -12, bottom: 0 }}
              barGap={6}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                vertical={false}
                stroke="#E3E8EF"
              />
              <XAxis
                dataKey="label"
                axisLine={false}
                tickLine={false}
                tick={{ fill: "#64748B", fontSize: 12 }}
              />
              <YAxis
                axisLine={false}
                tickLine={false}
                tickFormatter={formatCompactCurrency}
                tick={{ fill: "#64748B", fontSize: 11 }}
                width={52}
              />
              <Tooltip
                cursor={{ fill: "rgba(116, 174, 212, 0.14)" }}
                contentStyle={{
                  backgroundColor: "#FFFFFF",
                  border: "1px solid #E3E8EF",
                  borderRadius: "12px",
                  boxShadow: "none",
                  color: "#002248",
                  fontSize: "12px",
                }}
                labelStyle={{
                  color: "#002248",
                  fontWeight: 600,
                  marginBottom: "4px",
                }}
                formatter={(value: number, name: string) => [
                  formatCurrency(value),
                  name === "income" ? "Income" : "Expense",
                ]}
              />
              <Bar
                dataKey="income"
                fill="#2680BE"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
              <Bar
                dataKey="expense"
                fill="#002248"
                radius={[6, 6, 0, 0]}
                maxBarSize={28}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </section>
  );
}
