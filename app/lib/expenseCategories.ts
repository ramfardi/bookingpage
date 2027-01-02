/*
 * Expense categories (editor -> 💰 Earnings). Shared by the browser and the
 * server (app/lib/expenses.ts). Labels are English; the editor translates
 * them with useT, emails with ownerText.
 */

export const EXPENSE_CATEGORIES = [
  { key: "products", icon: "🧴", label: "Shampoo & products" },
  { key: "fuel", icon: "⛽", label: "Fuel" },
  { key: "vehicle", icon: "🚐", label: "Van & vehicle" },
  { key: "rent", icon: "🏠", label: "Rent & utilities" },
  { key: "insurance", icon: "🛡️", label: "Insurance" },
  { key: "equipment", icon: "✂️", label: "Tools & equipment" },
  { key: "software", icon: "💻", label: "Software & phone" },
  { key: "marketing", icon: "📣", label: "Marketing" },
  { key: "fees", icon: "🏦", label: "Bank & card fees" },
  { key: "other", icon: "📦", label: "Other" },
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]["key"];

export const isExpenseCategory = (v: unknown): v is ExpenseCategory => EXPENSE_CATEGORIES.some((c) => c.key === v);

export const categoryLabel = (key: string) => EXPENSE_CATEGORIES.find((c) => c.key === key)?.label ?? "Other";
export const categoryIcon = (key: string) => EXPENSE_CATEGORIES.find((c) => c.key === key)?.icon ?? "📦";
