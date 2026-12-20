import { CategoriesClient } from "@/components/categories/CategoriesClient";
import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types/database";

export const dynamic = "force-dynamic";

export default async function CategoriesPage() {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("id, owner_id, name, type, created_at")
    .order("name", { ascending: true });

  return (
    <div className="space-y-4">
      {error && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-700"
        >
          Failed to load categories: {error.message}
        </div>
      )}
      <CategoriesClient initialCategories={(data ?? []) as Category[]} />
    </div>
  );
}
