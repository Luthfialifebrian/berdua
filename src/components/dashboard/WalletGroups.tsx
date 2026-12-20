import Link from "next/link";
import { Banknote, Landmark, Smartphone } from "lucide-react";
import { formatCurrency } from "@/lib/format";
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

interface WalletGroupsProps {
  wallets: Wallet[];
}

export function WalletGroups({ wallets }: WalletGroupsProps) {
  return (
    <section className="card p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h2 className="text-sm font-semibold text-brand-navy">Wallets</h2>
          <p className="text-xs text-slate-400">Grouped by account type</p>
        </div>
        <Link
          href="/wallets"
          className="text-xs font-medium text-brand-primary transition-colors hover:text-brand-deep"
        >
          Manage
        </Link>
      </div>

      {wallets.length === 0 ? (
        <div className="rounded-xl border border-dashed border-surface-border bg-surface-muted/50 px-4 py-8 text-center">
          <p className="text-sm text-slate-500">No wallets added yet.</p>
          <Link href="/wallets" className="btn-primary mt-3">
            Add first wallet
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {WALLET_TYPE_ORDER.map((type) => {
            const group = wallets.filter((w) => w.type === type);
            if (group.length === 0) return null;
            const Icon = TYPE_ICONS[type];
            const subtotal = group.reduce(
              (sum, w) => sum + Number(w.balance),
              0
            );

            return (
              <div key={type} className="space-y-2">
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wide text-slate-500">
                    <Icon className="h-3.5 w-3.5 text-brand-deep" />
                    <span>{WALLET_TYPE_LABELS[type]}</span>
                  </div>
                  <span className="text-xs font-semibold tabular-nums text-brand-deep">
                    {formatCurrency(subtotal)}
                  </span>
                </div>
                <div className="divide-y divide-surface-border overflow-hidden rounded-xl border border-surface-border">
                  {group.map((wallet) => (
                    <div
                      key={wallet.id}
                      className="flex items-center justify-between bg-white px-3.5 py-2.5"
                    >
                      <span className="truncate text-sm font-medium text-brand-navy">
                        {wallet.name}
                      </span>
                      <span className="ml-3 shrink-0 text-sm font-semibold tabular-nums text-brand-navy">
                        {formatCurrency(wallet.balance)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
