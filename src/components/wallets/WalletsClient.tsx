"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Banknote,
  Landmark,
  Pencil,
  Plus,
  Smartphone,
  Trash2,
} from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { formatCurrency } from "@/lib/format";
import { createClient } from "@/lib/supabase/client";
import {
  WALLET_TYPE_LABELS,
  WALLET_TYPE_ORDER,
  type Wallet,
  type WalletType,
} from "@/types/database";

const TYPE_ICONS: Record<WalletType, typeof Landmark> = {
  mbanking: Landmark,
  ewallet: Smartphone,
  cash: Banknote,
};

interface WalletsClientProps {
  initialWallets: Wallet[];
}

export function WalletsClient({ initialWallets }: WalletsClientProps) {
  const router = useRouter();
  const [wallets, setWallets] = useState<Wallet[]>(initialWallets);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingWallet, setEditingWallet] = useState<Wallet | null>(null);
  const [deletingWallet, setDeletingWallet] = useState<Wallet | null>(null);

  const [name, setName] = useState("");
  const [type, setType] = useState<WalletType>("mbanking");
  const [balance, setBalance] = useState("0");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);

  const totalBalance = wallets.reduce((sum, w) => sum + Number(w.balance), 0);

  function openCreate() {
    setEditingWallet(null);
    setName("");
    setType("mbanking");
    setBalance("0");
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(wallet: Wallet) {
    setEditingWallet(wallet);
    setName(wallet.name);
    setType(wallet.type);
    setBalance(String(wallet.balance));
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    const parsedBalance = Number(balance === "" ? "0" : balance);

    if (!trimmedName) {
      setFormError("Wallet name is required.");
      return;
    }

    if (!Number.isFinite(parsedBalance)) {
      setFormError("Enter a valid numeric balance.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      if (editingWallet) {
        const { data, error } = await supabase
          .from("wallets")
          .update({
            name: trimmedName,
            type,
            balance: parsedBalance,
          })
          .eq("id", editingWallet.id)
          .select("id, owner_id, name, type, balance, created_at")
          .single();

        if (error) {
          setFormError(error.message);
          return;
        }

        const updated = data as Wallet;
        setWallets((prev) =>
          prev.map((w) => (w.id === updated.id ? updated : w))
        );
      } else {
        const { data, error } = await supabase
          .from("wallets")
          .insert({
            name: trimmedName,
            type,
            balance: parsedBalance,
          })
          .select("id, owner_id, name, type, balance, created_at")
          .single();

        if (error) {
          setFormError(error.message);
          return;
        }

        setWallets((prev) => [...prev, data as Wallet]);
      }

      setModalOpen(false);
      router.refresh();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save wallet."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deletingWallet) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("wallets")
        .delete()
        .eq("id", deletingWallet.id);

      if (error) {
        if (error.code === "23503") {
          setDeleteError(
            "This wallet is used by existing transactions. Delete or reassign those transactions first."
          );
        } else {
          setDeleteError(error.message);
        }
        return;
      }

      setWallets((prev) => prev.filter((w) => w.id !== deletingWallet.id));
      setDeletingWallet(null);
      router.refresh();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete wallet."
      );
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-semibold tracking-tight text-brand-navy">
            Wallets
          </h1>
          <p className="text-xs text-slate-500">
            Total across {wallets.length}{" "}
            {wallets.length === 1 ? "wallet" : "wallets"}:{" "}
            <span className="font-semibold tabular-nums text-brand-deep">
              {formatCurrency(totalBalance)}
            </span>
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" />
          <span>Add Wallet</span>
        </button>
      </div>

      {wallets.length === 0 ? (
        <div className="card px-6 py-12 text-center">
          <p className="text-sm font-medium text-brand-navy">No wallets yet</p>
          <p className="mt-1 text-xs text-slate-400">
            Add your m-Banking, e-Wallet, or Cash accounts to start tracking.
          </p>
          <button type="button" onClick={openCreate} className="btn-primary mt-4">
            <Plus className="h-4 w-4" />
            <span>Create first wallet</span>
          </button>
        </div>
      ) : (
        <div className="space-y-5">
          {WALLET_TYPE_ORDER.map((walletType) => {
            const group = wallets.filter((w) => w.type === walletType);
            if (group.length === 0) return null;
            const Icon = TYPE_ICONS[walletType];
            const subtotal = group.reduce(
              (sum, w) => sum + Number(w.balance),
              0
            );

            return (
              <section key={walletType} className="space-y-2.5">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
                    <Icon className="h-3.5 w-3.5 text-brand-deep" />
                    <span>{WALLET_TYPE_LABELS[walletType]}</span>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-brand-deep">
                    {formatCurrency(subtotal)}
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-2">
                  {group.map((wallet) => (
                    <div
                      key={wallet.id}
                      className="card flex items-center justify-between gap-3 p-4"
                    >
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-brand-navy">
                          {wallet.name}
                        </p>
                        <p className="mt-1 text-lg font-semibold tabular-nums text-brand-deep">
                          {formatCurrency(wallet.balance)}
                        </p>
                      </div>
                      <div className="flex shrink-0 items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(wallet)}
                          className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-surface-muted hover:text-brand-primary"
                          aria-label={`Edit ${wallet.name}`}
                        >
                          <Pencil className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setDeleteError(null);
                            setDeletingWallet(wallet);
                          }}
                          className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                          aria-label={`Delete ${wallet.name}`}
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingWallet ? "Edit Wallet" : "Add Wallet"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="wallet-name" className="label-text">
              Wallet Name
            </label>
            <input
              id="wallet-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. BCA Mobile, GoPay, Cash"
              className="input-field"
            />
          </div>

          <div>
            <span className="label-text">Account Type</span>
            <div className="grid grid-cols-3 gap-2">
              {WALLET_TYPE_ORDER.map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setType(option)}
                  className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                    type === option
                      ? "border-brand-primary bg-brand-primary text-white"
                      : "border-surface-border bg-white text-slate-600 hover:border-brand-sky"
                  }`}
                >
                  {WALLET_TYPE_LABELS[option]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label htmlFor="wallet-balance" className="label-text">
              {editingWallet ? "Current Balance" : "Opening Balance"}
            </label>
            <input
              id="wallet-balance"
              type="number"
              step="0.01"
              value={balance}
              onChange={(e) => setBalance(e.target.value)}
              className="input-field tabular-nums"
            />
            <p className="mt-1.5 text-[11px] text-slate-400">
              Future transactions automatically update this balance via database
              triggers.
            </p>
          </div>

          {formError && (
            <p className="rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
              {formError}
            </p>
          )}

          <div className="flex items-center justify-end gap-2.5 pt-2">
            <button
              type="button"
              onClick={() => setModalOpen(false)}
              className="btn-secondary"
              disabled={saving}
            >
              Cancel
            </button>
            <button type="submit" disabled={saving} className="btn-primary">
              {saving
                ? "Saving..."
                : editingWallet
                ? "Save Changes"
                : "Create Wallet"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingWallet)}
        title="Delete Wallet"
        description={`Delete "${deletingWallet?.name ?? ""}"? Wallets referenced by existing transactions cannot be removed until those transactions are deleted or moved.`}
        loading={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={() => {
          setDeletingWallet(null);
          setDeleteError(null);
        }}
      />
    </div>
  );
}
