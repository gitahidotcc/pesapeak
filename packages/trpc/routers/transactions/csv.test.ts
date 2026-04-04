import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { buildExpensesCsv, centsToMajorString, escapeCsvCell, formatTransactionDateCsv } from "./csv";

describe("escapeCsvCell", () => {
  it("leaves simple text unchanged", () => {
    assert.equal(escapeCsvCell("hello"), "hello");
  });

  it("wraps fields containing commas and doubles quotes", () => {
    assert.equal(escapeCsvCell('say "hi"'), '"say ""hi"""');
    assert.equal(escapeCsvCell("a,b"), '"a,b"');
  });

  it("wraps newlines", () => {
    assert.equal(escapeCsvCell("line1\nline2"), '"line1\nline2"');
    assert.equal(escapeCsvCell("a\rb"), '"a\rb"');
  });
});

describe("centsToMajorString", () => {
  it("formats cents as decimal", () => {
    assert.equal(centsToMajorString(1099), "10.99");
    assert.equal(centsToMajorString(0), "0.00");
  });
});

describe("formatTransactionDateCsv", () => {
  it("returns YYYY-MM-DD in UTC", () => {
    assert.equal(formatTransactionDateCsv(new Date(Date.UTC(2024, 0, 15))), "2024-01-15");
  });
});

describe("buildExpensesCsv", () => {
  it("includes header and escaped notes", () => {
    const csv = buildExpensesCsv([
      {
        id: "t1",
        amount: 100,
        date: new Date(Date.UTC(2024, 5, 1)),
        time: "14:30",
        notes: 'Coffee, "large"',
        isFee: false,
        categoryName: "Food",
        accountName: "Cash",
        accountCurrency: "USD",
        tagNames: ["work", "social"],
      },
    ]);
    assert.ok(csv.startsWith("date,time,amount_major,currency,account,category,tags,notes,is_fee,id\r\n"));
    assert.ok(csv.includes('"Coffee, ""large"""'));
    assert.ok(csv.includes("social; work"));
  });
});
