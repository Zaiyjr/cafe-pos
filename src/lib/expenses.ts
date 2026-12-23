import { toMoneyNumber } from '@/lib/money';

export const EXPENSE_CATEGORIES = [
  { value: 'INGREDIENTS', label: 'ວັດຖຸດິບ (ກາເຟ/ນົມ/ນ້ຳກ້ອນ)' },
  { value: 'SUPPLIES', label: 'ອຸປະກອນ/ແກ້ວ/ຫຼອດ' },
  { value: 'UTILITIES', label: 'ຄ່ານ້ຳ/ຄ່າໄຟ/ອິນເຕີເນັດ' },
  { value: 'RENT', label: 'ຄ່າເຊົ່າຮ້ານ' },
  { value: 'SALARY', label: 'ຄ່າແຮງງານ/ເງິນເດືອນ' },
  { value: 'OTHER', label: 'ອື່ນໆ' },
] as const;

export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number]['value'];

export function isExpenseCategory(value: string): value is ExpenseCategory {
  return EXPENSE_CATEGORIES.some((c) => c.value === value);
}

export function getExpenseCategoryLabel(value: string): string {
  return EXPENSE_CATEGORIES.find((c) => c.value === value)?.label ?? 'ອື່ນໆ';
}

export interface SerializedExpense {
  id: string;
  title: string;
  category: string;
  amount: number;
  expenseDate: string;
  note: string | null;
  createdBy: { id: string; name: string } | null;
  createdAt: string;
}

export function serializeExpense(expense: {
  id: string;
  title: string;
  category: string;
  amount: unknown;
  expenseDate: Date;
  note: string | null;
  createdBy?: { id: string; name: string } | null;
  createdAt: Date;
}): SerializedExpense {
  return {
    id: expense.id,
    title: expense.title,
    category: expense.category,
    amount: toMoneyNumber(expense.amount as Parameters<typeof toMoneyNumber>[0]),
    expenseDate: expense.expenseDate.toISOString(),
    note: expense.note,
    createdBy: expense.createdBy ?? null,
    createdAt: expense.createdAt.toISOString(),
  };
}
