export type WalletType = "mbanking" | "ewallet" | "cash";
export type TransactionType = "income" | "expense" | "transfer";
export type CategoryType = "income" | "expense";

export interface Wallet {
  id: string;
  owner_id: string;
  name: string;
  type: WalletType;
  balance: number;
  created_at: string;
}

export interface Category {
  id: string;
  owner_id: string;
  name: string;
  type: CategoryType;
  created_at: string;
}

export interface Transaction {
  id: string;
  owner_id: string;
  type: TransactionType;
  wallet_id: string;
  to_wallet_id: string | null;
  category_id: string | null;
  amount: number;
  note: string | null;
  created_at: string;
}

export interface TransactionWithRelations extends Transaction {
  wallet: Pick<Wallet, "id" | "name" | "type"> | null;
  to_wallet: Pick<Wallet, "id" | "name" | "type"> | null;
  category: Pick<Category, "id" | "name" | "type"> | null;
}

export const WALLET_TYPE_LABELS: Record<WalletType, string> = {
  mbanking: "m-Banking",
  ewallet: "e-Wallet",
  cash: "Cash",
};

export const WALLET_TYPE_ORDER: WalletType[] = ["mbanking", "ewallet", "cash"];

export const TRANSACTION_TYPE_LABELS: Record<TransactionType, string> = {
  income: "Income",
  expense: "Expense",
  transfer: "Transfer",
};
