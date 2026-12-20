"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowDownLeft, ArrowUpRight, Pencil, Plus, Trash2 } from "lucide-react";
import { ConfirmDialog } from "@/components/ui/ConfirmDialog";
import { Modal } from "@/components/ui/Modal";
import { createClient } from "@/lib/supabase/client";
import type { Category, CategoryType } from "@/types/database";

interface CategoriesClientProps {
  initialCategories: Category[];
}

export function CategoriesClient({ initialCategories }: CategoriesClientProps) {
  const router = useRouter();
  const [categories, setCategories] = useState<Category[]>(initialCategories);
  const [activeTab, setActiveTab] = useState<CategoryType>("expense");

  const [modalOpen, setModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [deletingCategory, setDeletingCategory] = useState<Category | null>(
    null
  );

  const [name, setName] = useState("");
  const [type, setType] = useState<CategoryType>("expense");
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const filtered = categories
    .filter((c) => c.type === activeTab)
    .sort((a, b) => a.name.localeCompare(b.name));

  function openCreate() {
    setEditingCategory(null);
    setName("");
    setType(activeTab);
    setFormError(null);
    setModalOpen(true);
  }

  function openEdit(category: Category) {
    setEditingCategory(category);
    setName(category.name);
    setType(category.type);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setFormError(null);

    const trimmedName = name.trim();
    if (!trimmedName) {
      setFormError("Category name is required.");
      return;
    }

    setSaving(true);
    try {
      const supabase = createClient();

      if (editingCategory) {
        const { data, error } = await supabase
          .from("categories")
          .update({ name: trimmedName, type })
          .eq("id", editingCategory.id)
          .select("id, owner_id, name, type, created_at")
          .single();

        if (error) {
          setFormError(error.message);
          return;
        }

        const updated = data as Category;
        setCategories((prev) =>
          prev.map((c) => (c.id === updated.id ? updated : c))
        );
        setActiveTab(updated.type);
      } else {
        const { data, error } = await supabase
          .from("categories")
          .insert({ name: trimmedName, type })
          .select("id, owner_id, name, type, created_at")
          .single();

        if (error) {
          setFormError(error.message);
          return;
        }

        const created = data as Category;
        setCategories((prev) => [...prev, created]);
        setActiveTab(created.type);
      }

      setModalOpen(false);
      router.refresh();
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : "Failed to save category."
      );
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete() {
    if (!deletingCategory) return;
    setDeleting(true);
    setDeleteError(null);

    try {
      const supabase = createClient();
      const { error } = await supabase
        .from("categories")
        .delete()
        .eq("id", deletingCategory.id);

      if (error) {
        setDeleteError(error.message);
        return;
      }

      setCategories((prev) =>
        prev.filter((c) => c.id !== deletingCategory.id)
      );
      setDeletingCategory(null);
      router.refresh();
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : "Failed to delete category."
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
            Categories
          </h1>
          <p className="text-xs text-slate-500">
            Organize your income and expense labels
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary shrink-0">
          <Plus className="h-4 w-4" />
          <span>Add</span>
        </button>
      </div>

      {/* Segmented type tabs */}
      <div className="card grid grid-cols-2 gap-1 p-1">
        <button
          type="button"
          onClick={() => setActiveTab("expense")}
          className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            activeTab === "expense"
              ? "bg-brand-deep text-white"
              : "text-slate-500 hover:text-brand-navy"
          }`}
        >
          <ArrowUpRight className="h-4 w-4" />
          <span>Expense</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab("income")}
          className={`flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
            activeTab === "income"
              ? "bg-brand-primary text-white"
              : "text-slate-500 hover:text-brand-navy"
          }`}
        >
          <ArrowDownLeft className="h-4 w-4" />
          <span>Income</span>
        </button>
      </div>

      {filtered.length === 0 ? (
        <div className="card px-6 py-12 text-center">
          <p className="text-sm font-medium text-brand-navy">
            No {activeTab} categories yet
          </p>
          <p className="mt-1 text-xs text-slate-400">
            {activeTab === "expense"
              ? "Examples: Food, Groceries, Transport, Bills."
              : "Examples: Salary, Bonus, Freelance, Refund."}
          </p>
          <button type="button" onClick={openCreate} className="btn-primary mt-4">
            <Plus className="h-4 w-4" />
            <span>Add {activeTab} category</span>
          </button>
        </div>
      ) : (
        <div className="card divide-y divide-surface-border">
          {filtered.map((category) => (
            <div
              key={category.id}
              className="flex items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span
                  className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl ${
                    category.type === "income"
                      ? "bg-brand-sky/20 text-brand-deep"
                      : "bg-brand-navy/10 text-brand-navy"
                  }`}
                >
                  {category.type === "income" ? (
                    <ArrowDownLeft className="h-4 w-4" />
                  ) : (
                    <ArrowUpRight className="h-4 w-4" />
                  )}
                </span>
                <span className="truncate text-sm font-medium text-brand-navy">
                  {category.name}
                </span>
              </div>

              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => openEdit(category)}
                  className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-surface-muted hover:text-brand-primary"
                  aria-label={`Edit ${category.name}`}
                >
                  <Pencil className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDeleteError(null);
                    setDeletingCategory(category);
                  }}
                  className="rounded-xl p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                  aria-label={`Delete ${category.name}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        title={editingCategory ? "Edit Category" : "Add Category"}
        onClose={() => setModalOpen(false)}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div>
            <label htmlFor="category-name" className="label-text">
              Category Name
            </label>
            <input
              id="category-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={
                type === "expense" ? "e.g. Food & Dining" : "e.g. Salary"
              }
              className="input-field"
            />
          </div>

          <div>
            <span className="label-text">Type</span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setType("expense")}
                className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                  type === "expense"
                    ? "border-brand-deep bg-brand-deep text-white"
                    : "border-surface-border bg-white text-slate-600 hover:border-brand-sky"
                }`}
              >
                Expense
              </button>
              <button
                type="button"
                onClick={() => setType("income")}
                className={`rounded-xl border px-3 py-2.5 text-xs font-medium transition-colors ${
                  type === "income"
                    ? "border-brand-primary bg-brand-primary text-white"
                    : "border-surface-border bg-white text-slate-600 hover:border-brand-sky"
                }`}
              >
                Income
              </button>
            </div>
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
                : editingCategory
                ? "Save Changes"
                : "Create Category"}
            </button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingCategory)}
        title="Delete Category"
        description={`Delete "${deletingCategory?.name ?? ""}"? Past transactions will keep their amount and wallet, with the category cleared.`}
        loading={deleting}
        error={deleteError}
        onConfirm={handleDelete}
        onClose={() => {
          setDeletingCategory(null);
          setDeleteError(null);
        }}
      />
    </div>
  );
}
