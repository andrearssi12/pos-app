import { describe, it, expect } from "vitest"
import { buildCsv, escapeCsvCell } from "@/lib/csv"
import { formatEnumLabel } from "@/lib/utils"

describe("csv and formatting helpers", () => {
  it("escapes CSV cells with quotes, commas, and newlines", () => {
    expect(escapeCsvCell("Coffee")).toBe("Coffee")
    expect(escapeCsvCell('Kopi "Susu", Dingin')).toBe('"Kopi ""Susu"", Dingin"')
    expect(escapeCsvCell(null)).toBe("")
    expect(escapeCsvCell(undefined)).toBe("")
    expect(escapeCsvCell(15000)).toBe("15000")
  })

  it("builds a complete CSV string from headers and rows", () => {
    const csv = buildCsv(
      ["SKU", "Name", "Price"],
      [
        ["SKU-1", "Espresso, Hot", 20000],
        ["SKU-2", "Latte", 25000],
      ]
    )
    expect(csv).toBe('SKU,Name,Price\nSKU-1,"Espresso, Hot",20000\nSKU-2,Latte,25000')
  })

  it("formats enum labels cleanly", () => {
    expect(formatEnumLabel("DEBIT_CARD")).toBe("DEBIT CARD")
    expect(formatEnumLabel("STOCK_IN")).toBe("STOCK IN")
    expect(formatEnumLabel("CANCELLATION_REVERSAL")).toBe("CANCELLATION REVERSAL")
  })
})
