import Link from "next/link";
import { ArrowDownLeft, ArrowUpRight, Plus } from "lucide-react";
import {
  CashflowChart,
  type MonthlyCashflowPoint,
} from "@/components/dashboard/CashflowChart";
import { RecentTransactions } from "@/components/dashboard/RecentTransactions";
import { WalletGroups } from "@/components/dashboard/WalletGroups";
import {
  formatCurrency,
  getMonthLabel,
  getMonthShortLabel,
  getRecentMonthKeys,
  toMonthKey,
} from "@/lib/format";
import { createClient } from "@/lib/supabase/server";
import type { TransactionWithRelations, Wallet } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const supabase = await createClient();

  const monthKeys = getRecentMonthKeys(6);
  const currentMonthKey = monthKeys[monthKeys.length - 1];
  const [firstYear, firstMonth] = monthKeys[0].split("-").map(Number);
  const rangeStart = new Date(firstYear, firstMonth - 1, 1, 0, 0, 0, 0).toISOString();

  const [walletsResult, recentResult, cashflowResult] = await Promise.all([
    supabase
      .from("wallets")
      .select("id, owner_id, name, type, balance, created_at")
      .order("created_at", { ascending: true }),
    supabase
      .from("transactions")
      .select(
        `
        id,
        owner_id,
        type,
        wallet_id,
        to_wallet_id,
        category_id,
        amount,
        note,
        created_at,
        wallet:wallets!transactions_wallet_id_fkey(id, name, type),
        to_wallet:wallets!transactions_to_wallet_id_fkey(id, name, type),
        category:categories(id, name, type)
      `
      )
      .order("created_at", { ascending: false })
      .limit(5),
    supabase
      .from("transactions")
      .select("type, amount, created_at")
      .in("type", ["income", "expense"])
      .gte("created_at", rangeStart)
      .order("created_at", { ascending: true }),
  ]);

  const wallets = (walletsResult.data ?? []) as Wallet[];
  const recentTransactions = (recentResult.data ??
    []) as unknown as TransactionWithRelations[];
  const cashflowRows = cashflowResult.data ?? [];

  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance), 0);

  const monthMap = new Map<string, { income: number; expense: number }>();
  for (const key of monthKeys) {
    monthMap.set(key, { income: 0, expense: 0 });
  }

  for (const row of cashflowRows) {
    const key = toMonthKey(row.created_at);
    const bucket = monthMap.get(key);
    if (!bucket) continue;
    const amount = Number(row.amount);
    if (row.type === "income") {
      bucket.income += amount;
    } else if (row.type === "expense") {
      bucket.expense += amount;
    }
  }

  const cashflowData: MonthlyCashflowPoint[] = monthKeys.map((key) => {
    const bucket = monthMap.get(key) ?? { income: 0, expense: 0 };
    return {
      month: key,
      label: getMonthShortLabel(key),
      income: bucket.income,
      expense: bucket.expense,
    };
  });

  const currentTotals = monthMap.get(currentMonthKey) ?? {
    income: 0,
    expense: 0,
  };
  const netThisMonth = currentTotals.income - currentTotals.expense;

  const loadError =
    walletsResult.error?.message ||
    recentResult.error?.message ||
    cashflowResult.error?.message ||
    null;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-brand-navy">
            Overview
          </h1>
          <p className="text-xs text-slate-500">
            {getMonthLabel(currentMonthKey)} snapshot
          </p>
        </div>
        <Link href="/transactions" className="btn-primary shrink-0 px-3.5 py-2">
          <Plus className="h-4 w-4" />
          <span>New</span>
        </Link>
      </div>

      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          Failed to load dashboard data: {loadError}
        </div>
      )}

      {/* Hero balance card + monthly income/expense */}
      <section className="overflow-hidden rounded-2xl border border-brand-deep bg-brand-deep text-white">
        <div className="p-5 sm:p-6">
          <p className="text-xs font-medium uppercase tracking-wider text-brand-sky">
            Total Balance
          </p>
          <p className="mt-1.5 text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl">
            {formatCurrency(totalBalance)}
          </p>
          <p className="mt-2 text-xs text-white/75">
            Net this month:{" "}
            <span className="font-medium tabular-nums text-white">
              {netThisMonth >= 0 ? "+" : ""}
              {formatCurrency(netThisMonth)}
            </span>
          </p>
        </div>

        <div className="grid grid-cols-2 divide-x divide-white/15 border-t border-white/15 bg-brand-navy/35">
          <div className="p-4 sm:px-6">
            <div className="flex items-center gap-1.5 text-xs text-brand-sky">
              <ArrowDownLeft className="h-3.5 w-3.5" />
              <span>Monthly Income</span>
            </div>
            <p className="mt-1 text-base font-semibold tabular-nums sm:text-lg">
              {formatCurrency(currentTotals.income)}
            </p>
          </div>
          <div className="p-4 sm:px-6">
            <div className="flex items-center gap-1.5 text-xs text-brand-sky">
              <ArrowUpRight className="h-3.5 w-3.5" />
              <span>Monthly Expense</span>
            </div>
            <p className="mt-1 text-base font-semibold tabular-nums sm:text-lg">
              {formatCurrency(currentTotals.expense)}
            </p>
          </div>
        </div>
      </section>

      <CashflowChart data={cashflowData} />

      <div className="grid gap-5 lg:grid-cols-2">
        <WalletGroups wallets={wallets} />
        <RecentTransactions transactions={recentTransactions} />
      </div>
    </div>
  );
}
