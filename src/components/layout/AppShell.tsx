"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeftRight,
  Home,
  Tags,
  Wallet as WalletIcon,
} from "lucide-react";
import { SignOutButton } from "@/components/layout/SignOutButton";

const NAV_ITEMS = [
  { href: "/", label: "Home", icon: Home },
  { href: "/transactions", label: "Transactions", shortLabel: "Activity", icon: ArrowLeftRight },
  { href: "/wallets", label: "Wallets", icon: WalletIcon },
  { href: "/categories", label: "Categories", shortLabel: "Tags", icon: Tags },
];

interface AppShellProps {
  userEmail: string;
  children: React.ReactNode;
}

export function AppShell({ userEmail, children }: AppShellProps) {
  const pathname = usePathname();

  const isActive = (href: string) => {
    if (href === "/") return pathname === "/";
    return pathname.startsWith(href);
  };

  return (
    <div className="min-h-screen bg-surface-muted md:flex">
      {/* Desktop Sidebar */}
      <aside className="hidden md:fixed md:inset-y-0 md:left-0 md:flex md:w-64 md:flex-col md:border-r md:border-surface-border md:bg-white">
        <div className="flex h-16 items-center gap-3 border-b border-surface-border px-6">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-deep text-white">
            <WalletIcon className="h-4 w-4" />
          </div>
          <div>
            <p className="text-sm font-semibold tracking-tight text-brand-navy">
              Berdua
            </p>
            <p className="text-[11px] text-slate-400">Personal Finance</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 p-4" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-colors ${
                  active
                    ? "bg-brand-deep text-white"
                    : "text-slate-600 hover:bg-surface-muted hover:text-brand-navy"
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-surface-border p-4">
          <p
            className="mb-2 truncate px-3 text-xs text-slate-500"
            title={userEmail}
          >
            {userEmail}
          </p>
          <SignOutButton />
        </div>
      </aside>

      {/* Main content area */}
      <div className="flex min-h-screen flex-1 flex-col md:pl-64">
        {/* Mobile Header */}
        <header className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-surface-border bg-white px-4 md:hidden">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-deep text-white">
              <WalletIcon className="h-4 w-4" />
            </div>
            <span className="text-sm font-semibold tracking-tight text-brand-navy">
              Berdua
            </span>
          </div>
          <SignOutButton compact />
        </header>

        <main className="mx-auto w-full max-w-5xl flex-1 px-4 pb-24 pt-5 sm:px-6 md:pb-10 md:pt-8">
          {children}
        </main>
      </div>

      {/* Mobile Bottom Navigation */}
      <nav
        className="fixed inset-x-0 bottom-0 z-40 border-t border-surface-border bg-white md:hidden"
        style={{ paddingBottom: "env(safe-area-inset-bottom)" }}
        aria-label="Bottom navigation"
      >
        <div className="mx-auto grid max-w-lg grid-cols-4">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors ${
                  active
                    ? "text-brand-primary"
                    : "text-slate-400 hover:text-brand-navy"
                }`}
              >
                <span
                  className={`flex h-7 w-11 items-center justify-center rounded-full transition-colors ${
                    active ? "bg-brand-sky/20 text-brand-deep" : ""
                  }`}
                >
                  <Icon className="h-4 w-4" />
                </span>
                <span>{item.shortLabel ?? item.label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
