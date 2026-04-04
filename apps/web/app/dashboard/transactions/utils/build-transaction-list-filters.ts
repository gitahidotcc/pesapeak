import type { PeriodFilter } from "../components/period-filter-dialog";

/** Query params aligned with `transactions.list` / `transactions.exportExpensesCsv`. */
export type TransactionListApiFilters = {
  startDate?: string;
  endDate?: string;
  accountId?: string;
  categoryId?: string;
  search?: string;
};

export function buildTransactionListFilters(
  filter: PeriodFilter,
  selectedAccountId: string | null | undefined,
  selectedCategoryId: string | null | undefined,
  searchQuery?: string
): TransactionListApiFilters {
  const params: TransactionListApiFilters = {};

  if (filter.type === "month" && filter.month !== undefined && filter.year !== undefined) {
    const startDate = new Date(Date.UTC(filter.year, filter.month, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(filter.year, filter.month + 1, 0, 23, 59, 59, 999));
    params.startDate = startDate.toISOString().split("T")[0];
    params.endDate = endDate.toISOString().split("T")[0];
  } else if (filter.type === "year" && filter.year !== undefined) {
    const startDate = new Date(Date.UTC(filter.year, 0, 1, 0, 0, 0, 0));
    const endDate = new Date(Date.UTC(filter.year, 11, 31, 23, 59, 59, 999));
    params.startDate = startDate.toISOString().split("T")[0];
    params.endDate = endDate.toISOString().split("T")[0];
  } else if (filter.type === "range" && filter.startDate && filter.endDate) {
    params.startDate = filter.startDate;
    params.endDate = filter.endDate;
  }

  if (selectedAccountId) {
    params.accountId = selectedAccountId;
  }

  if (selectedCategoryId) {
    params.categoryId = selectedCategoryId;
  }

  if (searchQuery && searchQuery.trim()) {
    params.search = searchQuery.trim();
  }

  return params;
}
