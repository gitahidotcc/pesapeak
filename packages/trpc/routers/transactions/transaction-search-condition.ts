import { like, or, sql } from "drizzle-orm";
import { categories, financialAccounts, transactions } from "@pesapeak/db/schema";

/**
 * Search notes, location name, category name, and account names (primary / transfer legs).
 * Used by transaction list and CSV export so behavior stays aligned.
 */
export function buildTransactionSearchCondition(searchTrimmed: string) {
  const searchTerm = `%${searchTrimmed}%`;
  return or(
    like(transactions.notes, searchTerm),
    like(transactions.locationName, searchTerm),
    sql`EXISTS (
          SELECT 1 FROM ${categories}
          WHERE ${categories.id} = ${transactions.categoryId}
          AND ${categories.name} LIKE ${searchTerm}
        )`,
    sql`EXISTS (
          SELECT 1 FROM ${financialAccounts}
          WHERE ${financialAccounts.id} = ${transactions.accountId}
          AND ${financialAccounts.name} LIKE ${searchTerm}
        )`,
    sql`EXISTS (
          SELECT 1 FROM ${financialAccounts}
          WHERE ${financialAccounts.id} = ${transactions.fromAccountId}
          AND ${financialAccounts.name} LIKE ${searchTerm}
        )`,
    sql`EXISTS (
          SELECT 1 FROM ${financialAccounts}
          WHERE ${financialAccounts.id} = ${transactions.toAccountId}
          AND ${financialAccounts.name} LIKE ${searchTerm}
        )`
  )!;
}
