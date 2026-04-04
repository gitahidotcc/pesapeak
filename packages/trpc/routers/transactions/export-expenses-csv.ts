import { and, asc, eq } from "drizzle-orm";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import { categories, financialAccounts, transactions } from "@pesapeak/db/schema";
import { authedProcedure } from "../../index";
import {
  buildExpenseExportFilename,
  buildExpensesCsv,
  type ExpenseCsvRowInput,
} from "./csv";
import { exportExpensesCsvInputSchema } from "./schemas";
import { buildTransactionSearchCondition } from "./transaction-search-condition";
import { buildTransactionConditions } from "./utils";

const EXPORT_MAX_ROWS = 10_000;

export const exportExpensesCsv = authedProcedure
  .input(exportExpensesCsvInputSchema)
  .output(
    z.object({
      csv: z.string(),
      filename: z.string(),
    })
  )
  .query(async ({ ctx, input }) => {
    const { search, ...filterFields } = input;
    const filters = { ...filterFields, type: "expense" as const };
    const baseConditions = buildTransactionConditions(ctx, filters);

    const whereClause =
      search && search.trim().length > 0
        ? and(...baseConditions, buildTransactionSearchCondition(search.trim()))
        : and(...baseConditions);

    const rawRows = await ctx.db
      .select({
        id: transactions.id,
        amount: transactions.amount,
        date: transactions.date,
        time: transactions.time,
        notes: transactions.notes,
        isFee: transactions.isFee,
        categoryName: categories.name,
        accountName: financialAccounts.name,
        accountCurrency: financialAccounts.currency,
      })
      .from(transactions)
      .leftJoin(categories, eq(transactions.categoryId, categories.id))
      .leftJoin(financialAccounts, eq(transactions.accountId, financialAccounts.id))
      .where(whereClause)
      .orderBy(asc(transactions.date), asc(transactions.time))
      .limit(EXPORT_MAX_ROWS + 1);

    if (rawRows.length > EXPORT_MAX_ROWS) {
      throw new TRPCError({
        code: "BAD_REQUEST",
        message: `This export is limited to ${EXPORT_MAX_ROWS} rows. Narrow your date range or filters and try again.`,
      });
    }

    const transactionIds = rawRows.map((r) => r.id);
    const tagsByTransactionId: Record<string, string[]> = {};

    if (transactionIds.length > 0) {
      const tagsData = await ctx.db.query.transactionTags.findMany({
        where: (tt, { inArray }) => inArray(tt.transactionId, transactionIds),
        with: {
          tag: true,
        },
      });

      for (const tt of tagsData) {
        if (!tagsByTransactionId[tt.transactionId]) {
          tagsByTransactionId[tt.transactionId] = [];
        }
        tagsByTransactionId[tt.transactionId].push(tt.tag.name);
      }
    }

    const rowsForCsv: ExpenseCsvRowInput[] = rawRows.map((r) => ({
      id: r.id,
      amount: r.amount,
      date: r.date ?? Date.now(),
      time: r.time ?? null,
      notes: r.notes ?? "",
      isFee: Boolean(r.isFee),
      categoryName: r.categoryName ?? null,
      accountName: r.accountName ?? null,
      accountCurrency: r.accountCurrency ?? null,
      tagNames: tagsByTransactionId[r.id] ?? [],
    }));

    const csv = buildExpensesCsv(rowsForCsv);
    const filename = buildExpenseExportFilename(input.startDate, input.endDate);

    return { csv, filename };
  });
