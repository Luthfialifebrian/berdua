"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { ArrowDownLeft, ArrowLeftRight, ArrowUpRight } from "lucide-react";
import { toDateTimeLocalValue } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import type {
  Category,
  TransactionType,
  TransactionWithRelations,
  Wallet,
} from "@/types/database";

const TX_TABS: { type: TransactionType; label: string; icon: typeof ArrowDownLeft }[] = [
  { type: "expense", label: "Expense", icon: ArrowUpRight },
  { type: "income", label: "Income", icon: ArrowDownLeft },
  { type: "transfer", label: "Transfer", icon: ArrowLeftRight },
];

interface TransactionFormProps {
  wallets: Wallet[];
  categories: Category[];
  editingTransaction?: TransactionWithRelations | null;
  submitLabel?: string;
  onSuccess: (saved: TransactionWithRelations, isEdit: boolean) => void;
  onCancel?: () => void;
}

const TRANSACTION_SELECT = `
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
`;

export function TransactionForm({
  wallets,
  categories,
  editingTransaction = null,
  submitLabel,
  onSuccess,
  onCancel,
}: TransactionFormProps) {
  const [type, setType] = useState<TransactionType>(
    editingTransaction?.type ?? "expense"
  );
  const [walletId, setWalletId] = useState<string>(
    editingTransaction?.wallet_id ?? wallets[0]?.id ?? ""
  );
  const [toWalletId, setToWalletId] = useState<string>(
    editingTransaction?.to_wallet_id ??
      wallets.find((w) => w.id !== (editingTransaction?.wallet_id ?? wallets[0]?.id))?.id ??
      ""
  );
  const [categoryId, setCategoryId] = useState<string>(
    editingTransaction?.category_id ?? ""
  );
  const [amount, setAmount] = useState<string>(
    editingTransaction ? String(editingTransaction.amount) : ""
  );
  const [note, setNote] = useState<string>(editingTransaction?.note ?? "");
  const [dateValue, setDateValue] = useState<string>(
    toDateTimeLocalValue(editingTransaction?.created_at)
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const matchingCategories = useMemo(
    () =>
      type === "transfer"
        ? []
        : categories.filter((c) => c.type === type),
    [categories, type]
  );

  const destinationWallets = useMemo(
    () => wallets.filter((w) => w.id !== walletId),
    [wallets, walletId]
  );

  // Keep category selection valid when switching tabs
  useEffect(() => {
    if (type === "transfer") {
      setCategoryId("");
      if (!toWalletId || toWalletId === walletId) {
        const nextDest = wallets.find((w) => w.id !== walletId);
        setToWalletId(nextDest?.id ?? "");
      }
      return;
    }

    if (
      categoryId &&
      !categories.some((c) => c.id === categoryId && c.type === type)
    ) {
      setCategoryId("");
    }
  }, [type, walletId, toWalletId, categoryId, wallets, categories]);

  // Keep destination wallet valid when source wallet changes
  useEffect(() => {
    if (type === "transfer" && toWalletId === walletId) {
      const nextDest = wallets.find((w) => w.id !== walletId);
      setToWalletId(nextDest?.id ?? "");
    }
  }, [walletId, toWalletId, type, wallets]);

  if (wallets.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-surface-border bg-surface-muted/50 px-4 py-8 text-center">
        <p className="text-sm font-medium text-brand-navy">
          Create a wallet first
        </p>
        <p className="mt-1 text-xs text-slate-400">
          Transactions need at least one wallet to track balances.
        </p>
        <Link href="/wallets" className="btn-primary mt-4">
          Go to Wallets
        </Link>
      </div>
    );
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      setError("Amount must be greater than 0.");
      return;
    }

    if (!walletId) {
      setError("Please select a wallet.");
      return;
    }

    if (type === "transfer") {
      if (wallets.length < 2) {
        setError("You need at least 2 wallets to make a transfer.");
        return;
      }
      if (!toWalletId || toWalletId === walletId) {
        setError("Select a different destination wallet.");
        return;
      }
    }

    const parsedDate = dateValue ? new Date(dateValue) : new Date();
    if (Number.isNaN(parsedDate.getTime())) {
      setError("Please enter a valid date and time.");
      return;
    }

    const payload = {
      type,
      wallet_id: walletId,
      to_wallet_id: type === "transfer" ? toWalletId : null,
      category_id: type === "transfer" ? null : categoryId || null,
      amount: parsedAmount,
      note: note.trim() || null,
      created_at: parsedDate.toISOString(),
    };

    setSaving(true);
    try {
      const supabase = createClient();

      if (editingTransaction) {
        const { data, error: updateError } = await supabase
          .from("transactions")
          .update(payload)
          .eq("id", editingTransaction.id)
          .select(TRANSACTION_SELECT)
          .single();

        if (updateError) {
          setError(updateError.message);
          return;
        }

        onSuccess(data as unknown as TransactionWithRelations, true);
      } else {
        const { data, error: insertError } = await supabase
          .from("transactions")
          .insert(payload)
          .select(TRANSACTION_SELECT)
          .single();

        if (insertError) {
          setError(insertError.message);
          return;
        }

        onSuccess(data as unknown as TransactionWithRelations, false);
        setAmount("");
        setNote("");
        setCategoryId("");
        setDateValue(toDateTimeLocalValue());
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Failed to save transaction."
      );
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {/* Type tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl border border-surface-border bg-surface-muted p-1">
        {TX_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = type === tab.type;
          return (
            <button
              key={tab.type}
              type="button"
              onClick={() => {
                setError(null);
                setType(tab.type);
              }}
              className={`flex items-center justify-center gap-1.5 rounded-lg px-2 py-2.5 text-xs font-semibold transition-colors sm:text-sm ${
                active
                  ? tab.type === "income"
                    ? "bg-brand-primary text-white"
                    : tab.type === "transfer"
                    ? "bg-brand-sky text-brand-navy"
                    : "bg-brand-deep text-white"
                  : "text-slate-500 hover:text-brand-navy"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Amount */}
      <div>
        <label
          htmlFor={editingTransaction ? "edit-tx-amount" : "tx-amount"}
          className="label-text"
        >
          Amount
        </label>
        <input
          id={editingTransaction ? "edit-tx-amount" : "tx-amount"}
          type="number"
          inputMode="decimal"
          min="0.01"
          step="0.01"
          required
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          placeholder="0"
          className="input-field py-3 text-lg font-semibold tabular-nums"
        />
      </div>

      {/* Wallet selectors */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={editingTransaction ? "edit-tx-wallet" : "tx-wallet"}
            className="label-text"
          >
            {type === "transfer" ? "From Wallet" : "Wallet"}
          </label>
          <select
            id={editingTransaction ? "edit-tx-wallet" : "tx-wallet"}
            value={walletId}
            onChange={(e) => setWalletId(e.target.value)}
            required
            className="input-field"
          >
            {wallets.map((w) => (
              <option key={w.id} value={w.id}>
                {w.name}
              </option>
            ))}
          </select>
        </div>

        {type === "transfer" ? (
          <div>
            <label
              htmlFor={
                editingTransaction ? "edit-tx-to-wallet" : "tx-to-wallet"
              }
              className="label-text"
            >
              To Wallet
            </label>
            {destinationWallets.length === 0 ? (
              <p className="rounded-xl border border-dashed border-surface-border bg-surface-muted px-3 py-2.5 text-xs text-slate-500">
                Add another wallet to transfer
              </p>
            ) : (
              <select
                id={editingTransaction ? "edit-tx-to-wallet" : "tx-to-wallet"}
                value={toWalletId}
                onChange={(e) => setToWalletId(e.target.value)}
                required
                className="input-field"
              >
                {destinationWallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name}
                  </option>
                ))}
              </select>
            )}
          </div>
        ) : (
          <div>
            <label
              htmlFor={editingTransaction ? "edit-tx-category" : "tx-category"}
              className="label-text"
            >
              Category
            </label>
            <select
              id={editingTransaction ? "edit-tx-category" : "tx-category"}
              value={categoryId}
              onChange={(e) => setCategoryId(e.target.value)}
              className="input-field"
            >
              <option value="">Uncategorized</option>
              {matchingCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* Note + Date */}
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label
            htmlFor={editingTransaction ? "edit-tx-note" : "tx-note"}
            className="label-text"
          >
            Note (Optional)
          </label>
          <input
            id={editingTransaction ? "edit-tx-note" : "tx-note"}
            type="text"
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={
              type === "transfer" ? "e.g. Top up e-wallet" : "e.g. Lunch"
            }
            className="input-field"
          />
        </div>

        <div>
          <label
            htmlFor={editingTransaction ? "edit-tx-date" : "tx-date"}
            className="label-text"
          >
            Date & Time
          </label>
          <input
            id={editingTransaction ? "edit-tx-date" : "tx-date"}
            type="datetime-local"
            required
            value={dateValue}
            onChange={(e) => setDateValue(e.target.value)}
            className="input-field"
          />
        </div>
      </div>

      {error && (
        <p
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs text-red-700"
        >
          {error}
        </p>
      )}

      <div className="flex items-center justify-end gap-2.5 pt-1">
        {onCancel && (
          <button
            type="button"
            onClick={onCancel}
            disabled={saving}
            className="btn-secondary"
          >
            Cancel
          </button>
        )}
        <button
          type="submit"
          disabled={saving || (type === "transfer" && destinationWallets.length === 0)}
          className={`btn-primary py-3 ${onCancel ? "" : "w-full sm:w-auto sm:px-6"}`}
        >
          {saving
            ? "Saving..."
            : submitLabel ??
              (editingTransaction
                ? "Save Changes"
                : `Add ${type.charAt(0).toUpperCase()}${type.slice(1)}`)}
        </button>
      </div>
    </form>
  );
}
