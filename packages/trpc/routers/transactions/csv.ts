/** RFC 4180-style field escaping for CSV rows. */
export function escapeCsvCell(value: string): string {
  if (/[",\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

export function centsToMajorString(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function formatTransactionDateCsv(value: Date | string | number): string {
  const d = value instanceof Date ? value : new Date(value);
  return d.toISOString().split("T")[0] ?? "";
}

const CSV_HEADERS = [
  "date",
  "time",
  "amount_major",
  "currency",
  "account",
  "category",
  "tags",
  "notes",
  "is_fee",
  "id",
] as const;

export type ExpenseCsvRowInput = {
  id: string;
  amount: number | null;
  date: Date | string | number;
  time: string | null;
  notes: string | null;
  isFee: boolean | null;
  categoryName: string | null;
  accountName: string | null;
  accountCurrency: string | null;
  tagNames: string[];
};

export function buildExpensesCsv(rows: ExpenseCsvRowInput[]): string {
  const lines = [CSV_HEADERS.join(",")];
  for (const row of rows) {
    const tagStr = [...row.tagNames].sort((a, b) => a.localeCompare(b)).join("; ");
    const cells = [
      formatTransactionDateCsv(row.date),
      row.time ?? "",
      centsToMajorString(row.amount ?? 0),
      row.accountCurrency ?? "",
      row.accountName ?? "",
      row.categoryName ?? "",
      tagStr,
      row.notes ?? "",
      row.isFee ? "true" : "false",
      row.id,
    ].map(escapeCsvCell);
    lines.push(cells.join(","));
  }
  return lines.join("\r\n");
}

export function buildExpenseExportFilename(startDate?: string, endDate?: string): string {
  if (startDate && endDate) {
    return `pesapeak-expenses-${startDate}_to_${endDate}.csv`;
  }
  if (startDate) {
    return `pesapeak-expenses-from-${startDate}.csv`;
  }
  if (endDate) {
    return `pesapeak-expenses-until-${endDate}.csv`;
  }
  return "pesapeak-expenses-all.csv";
}
