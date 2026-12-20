"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { LogOut } from "lucide-react";
import { createClient } from "@/lib/supabase/client";

interface SignOutButtonProps {
  compact?: boolean;
}

export function SignOutButton({ compact = false }: SignOutButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleSignOut() {
    setLoading(true);
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/login");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className={
        compact
          ? "inline-flex items-center gap-1.5 rounded-xl border border-surface-border bg-white px-3 py-2 text-xs font-medium text-slate-600 transition-colors hover:border-brand-sky hover:text-brand-deep disabled:opacity-50"
          : "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-600 transition-colors hover:bg-surface-muted hover:text-brand-navy disabled:opacity-50"
      }
      aria-label="Sign out"
    >
      <LogOut className="h-4 w-4 shrink-0" />
      <span>{loading ? "Signing out..." : "Sign out"}</span>
    </button>
  );
}
