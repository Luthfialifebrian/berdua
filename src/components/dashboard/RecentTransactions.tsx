import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { formatCurrency, formatTransactionDate } from "@/lib/format";
import type { TransactionWithRelations } from "@/types/database";

interface RecentTransactionsProps {
  transactions: TransactionWithRelations[];
}

export function RecentTransactions({ transactions }: RecentTransactionsProps) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-brand-navy">
            Recent Transactions
          </h2>
          <p className="text-xs text-slate-400">Latest 5 entries</p>
        </div>
        <Link
          href="/transactions"
          className="text-xs font-medium text-brand-primary transition-colors hover:text-brand-deep"
        >
          View all
        </Link>
      </div>

      {transactions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-surface-border bg-surface-muted/50 px-4 py-8 text-center">
          <p className="text-sm text-slate-500">No transactions yet.</p>
          <Link href="/transactions" className="btn-primary mt-3">
            Add transaction
          </Link>
        </div>
      ) : (
        <div className="divide-y divide-surface-border">
          {transactions.map((tx) => {
            const isIncome = tx.type === "income";
            const isTransfer = tx.type === "transfer";

            const title = isTransfer
              ? `${tx.wallet?.name ?? "Wallet"} → ${tx.to_wallet?.name ?? "Wallet"}`
              : tx.category?.name ?? (isIncome ? "Income" : "Expense");

            const subtitle = [
              tx.note?.trim() || (isTransfer ? "Transfer" : tx.wallet?.name),
              !isTransfer && tx.note?.trim() ? tx.wallet?.name : null,
              formatTransactionDate(tx.created_at),
            ]
              .filter(Boolean)
              .join(" · ");

            return (
              <div
                key={tx.id}
                className="flex items-center justify-between gap-3 py-3 first:pt-1 last:pb-1"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                      isIncome
                        ? "bg-brand-sky/20 text-brand-deep"
                        : isTransfer
                        ? "bg-surface-muted text-brand-primary"
                        : "bg-brand-navy/10 text-brand-navy"
                    }`}
                  >
                    {isIncome ? (
                      <ArrowDownLeft className="h-4 w-4" />
                    ) : isTransfer ? (
                      <ArrowLeftRight className="h-4 w-4" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-brand-navy">
                      {title}
                    </p>
                    <p className="truncate text-xs text-slate-400">
                      {subtitle}
                    </p>
                  </div>
                </div>

                <span
                  className={`shrink-0 text-sm font-semibold tabular-nums ${
                    isIncome
                      ? "text-brand-primary"
                      : isTransfer
                      ? "text-slate-600"
                      : "text-brand-navy"
                  }`}
                >
                  {isIncome ? "+" : isTransfer ? "" : "-"}
                  {formatCurrency(tx.amount)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
