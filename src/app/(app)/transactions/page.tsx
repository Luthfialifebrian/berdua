import { TransactionsClient } from "@/components/transactions/TransactionsClient";
import { createClient } from "@/lib/supabase/server";
import type {
  Category,
  TransactionWithRelations,
  Wallet,
} from "@/types/database";

export const dynamic = "force-dynamic";

export default async function TransactionsPage() {
  const supabase = await createClient();

  const [transactionsResult, walletsResult, categoriesResult] =
    await Promise.all([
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
        .order("created_at", { ascending: false }),
      supabase
        .from("wallets")
        .select("id, owner_id, name, type, balance, created_at")
        .order("created_at", { ascending: true }),
      supabase
        .from("categories")
        .select("id, owner_id, name, type, created_at")
        .order("name", { ascending: true }),
    ]);

  const loadError =
    transactionsResult.error?.message ||
    walletsResult.error?.message ||
    categoriesResult.error?.message ||
    null;

  return (
    <div className="space-y-4">
      {loadError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          Failed to load transactions: {loadError}
        </div>
      )}
      <TransactionsClient
        initialTransactions={
          (transactionsResult.data ?? []) as unknown as TransactionWithRelations[]
        }
        wallets={(walletsResult.data ?? []) as Wallet[]}
        categories={(categoriesResult.data ?? []) as Category[]}
      />
    </div>
  );
}
