"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowLeftRight,
  ArrowUpRight,
  Pencil,
  Trash2,
} from "lucide-react";
import { TransactionForm } from "@/components/transactions/TransactionForm";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import {
  formatCurrency,
  formatTransactionDate,
  getMonthLabel,
  toMonthKey,
} from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type {
  Category,
  TransactionType,
  TransactionWithRelations,
  Wallet,
} from "@/types/database";

interface TransactionsClientProps {
  initialTransactions: TransactionWithRelations[];
  wallets: Wallet[];
  categories: Category[];
}

export function TransactionsClient({
  initialTransactions,
  wallets,
  categories,
}: TransactionsClientProps) {
  const router = useRouter();
  const [transactions, setTransactions] =
    useState<TransactionWithRelations[]>(initialTransactions);

  const currentMonth = toMonthKey(new Date());
  const [monthFilter, setMonthFilter] = useState<string>(currentMonth);
  const [typeFilter, setTypeFilter] = useState<"all" | TransactionType>("all");
  const [walletFilter, setWalletFilter] = useState<string>("all");

  const [editingTx, setEditingTx] = useState<TransactionWithRelations | null>(
    null
  );
  const [deletingTx, setDeletingTx] = useState<TransactionWithRelations | null>(
    null
  );
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const monthOptions = useMemo(() => {
    const keys = new Set<string>([currentMonth]);
    for (const tx of transactions) {
      keys.add(toMonthKey(tx.created_at));
    }
    return Array.from(keys).sort((a, b) => b.localeCompare(a));
  }, [transactions, currentMonth]);

  const filteredTransactions = useMemo(() => {
    return transactions
      .filter((tx) => {
        if (monthFilter !== "all" && toMonthKey(tx.created_at) !== monthFilter) {
          return false;
        }
        if (typeFilter !== "all" && tx.type !== typeFilter) {
          return false;
        }
        if (
          walletFilter !== "all" &&
          tx.wallet_id !== walletFilter &&
          tx.to_wallet_id !== walletFilter
        ) {
          return false;
        }
        return true;
      })
      .sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
  }, [transactions, monthFilter, typeFilter, walletFilter]);

  const filteredSummary = useMemo(() => {
    let income = 0;
    let expense = 0;
    for (const tx of filteredTransactions) {
      const amount = Number(tx.amount);
      if (tx.type === "income") income += amount;
      if (tx.type === "expense") expense += amount;
    }
    return { income, expense };
  }, [filteredTransactions]);

  function flashStatus(message: string) {
    setStatusMessage(message);
    window.setTimeout(() => {
      setStatusMessage((prev) => (prev === message ? null : prev));
    }, 3000);
  }

  function handleSaved(saved: TransactionWithRelations, isEdit: boolean) {
    if (isEdit) {
      setTransactions((prev) =>
        prev.map((tx) => (tx.id === saved.id ? saved : tx))
      );
      setEditingTx(null);
      flashStatus("Transaction updated.");
    } else {
      setTransactions((prev) => [saved, ...prev]);
      const savedMonth = toMonthKey(saved.created_at);
      if (monthFilter !== "all" && monthFilter !== savedMonth) {
        setMonthFilter(savedMonth);
      }
      flashStatus("Transaction recorded.");
    }
    router.refresh();
  }

  async function handleDelete() {
    if (!deletingTx) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("transactions")
        .delete()
        .eq("id", deletingTx.id);

      if (error) {
        setDeleteError(error.message);
        return;
      }

      setTransactions((prev) => prev.filter((tx) => tx.id !== deletingTx.id));
      setDeletingTx(null);
      flashStatus("Transaction deleted.");
      router.refresh();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete transaction."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-brand-navy">
            Transactions
          </h1>
          <p className="text-xs text-slate-500">
            Quick entry and filterable history
          </p>
        </div>
        {statusMessage && (
          <span className="rounded-full border border-brand-sky bg-brand-sky/15 px-3 py-1 text-xs font-medium text-brand-deep">
            {statusMessage}
          </span>
        )}
      </div>

      {/* Fast Entry Card */}
      <section className="card p-4 sm:p-5">
        <TransactionForm
          wallets={wallets}
          categories={categories}
          onSuccess={handleSaved}
        />
      </section>

      {/* Filters + Summary */}
      <section className="card p-4 sm:p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-sm font-semibold text-brand-navy">History</h2>
          <span className="text-xs text-slate-400">
            {filteredTransactions.length}{" "}
            {filteredTransactions.length === 1 ? "entry" : "entries"}
          </span>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-3">
          <div>
            <label htmlFor="filter-month" className="label-text">
              Month
            </label>
            <select
              id="filter-month"
              value={monthFilter}
              onChange={(e) => setMonthFilter(e.target.value)}
              className="input-field py-2 text-xs sm:text-sm"
            >
              <option value="all">All months</option>
              {monthOptions.map((key) => (
                <option key={key} value={key}>
                  {getMonthLabel(key)}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="filter-type" className="label-text">
              Type
            </label>
            <select
              id="filter-type"
              value={typeFilter}
              onChange={(e) =>
                setTypeFilter(e.target.value as "all" | TransactionType)
              }
              className="input-field py-2 text-xs sm:text-sm"
            >
              <option value="all">All types</option>
              <option value="income">Income</option>
              <option value="expense">Expense</option>
              <option value="transfer">Transfer</option>
            </select>
          </div>

          <div>
            <label htmlFor="filter-wallet" className="label-text">
              Wallet
            </label>
            <select
              id="filter-wallet"
              value={walletFilter}
              onChange={(e) => setWalletFilter(e.target.value)}
              className="input-field py-2 text-xs sm:text-sm"
            >
              <option value="all">All wallets</option>
              {wallets.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Summary strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl border border-surface-border bg-surface-muted/70 p-3">
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Filtered Income
            </p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-brand-primary">
              +{formatCurrency(filteredSummary.income)}
            </p>
          </div>
          <div>
            <p className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
              Filtered Expense
            </p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-brand-navy">
              -{formatCurrency(filteredSummary.expense)}
            </p>
          </div>
        </div>

        {/* List */}
        <div className="mt-4">
          {filteredTransactions.length === 0 ? (
            <div className="rounded-xl border border-dashed border-surface-border bg-surface-muted/40 px-4 py-10 text-center text-sm text-slate-400">
              No transactions match the selected filters.
            </div>
          ) : (
            <div className="divide-y divide-surface-border">
              {filteredTransactions.map((tx) => {
                const isIncome = tx.type === "income";
                const isTransfer = tx.type === "transfer";

                const title = isTransfer
                  ? `${tx.wallet?.name ?? "Wallet"} → ${
                      tx.to_wallet?.name ?? "Wallet"
                    }`
                  : tx.category?.name ?? (isIncome ? "Income" : "Expense");

                const meta = [
                  isTransfer ? "Transfer" : tx.wallet?.name,
                  formatTransactionDate(tx.created_at),
                ]
                  .filter(Boolean)
                  .join(" · ");

                return (
                  <div
                    key={tx.id}
                    className="flex items-start justify-between gap-3 py-3.5 first:pt-1 last:pb-1"
                  >
                    <div className="flex min-w-0 items-start gap-3">
                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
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
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-medium text-brand-navy">
                          {title}
                        </p>
                        {tx.note && (
                          <p className="truncate text-xs text-slate-600">
                            {tx.note}
                          </p>
                        )}
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {meta}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <span
                        className={`text-sm font-semibold tabular-nums ${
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
                      <div className="flex items-center gap-0.5">
                        <button
                          type="button"
                          onClick={() => setEditingTx(tx)}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-surface-muted hover:text-brand-primary"
                          aria-label="Edit transaction"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingTx(tx);
                          }}
                          className="rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          aria-label="Delete transaction"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      <Modal
        open={Boolean(editingTx)}
        title="Edit Transaction"
        onClose={() => setEditingTx(null)}
      >
        {editingTx && (
          <TransactionForm
            wallets={wallets}
            categories={categories}
            editingTransaction={editingTx}
            onSuccess={handleSaved}
            onCancel={() => setEditingTx(null)}
          />
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingTx)}
        title="Delete Transaction"
        description="Remove this transaction? Affected wallet balances will be automatically recalculated."
        loading={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={() => {
          setDeletingTx(null);
          setDeleteError(null);
        }}
      />
    </div>
  );
}
