import { WalletsClient } from "@/components/wallets/WalletsClient";
import { createClient } from "@/lib/supabase/server";
import type { Wallet } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function WalletsPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("wallets")
    .select("id, owner_id, name, type, balance, created_at")
    .order("created_at", { ascending: true });

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          Failed to load wallets: {error.message}
        </div>
      )}
      <WalletsClient initialWallets={(data ?? []) as Wallet[]} />
    </div>
  );
}
