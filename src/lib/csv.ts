export type CsvCell = string | number | boolean | null | undefined

/** Escape a single cell value according to RFC 4180 CSV rules. */
export function escapeCsvCell(value: CsvCell): string {
  if (value === null || value === undefined) return ""
  const str = String(value)
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/** Build a CSV string from headers and row matrices. */
export function buildCsv(headers: string[], rows: CsvCell[][]): string {
  const headerLine = headers.map(escapeCsvCell).join(",")
  const rowLines = rows.map((row) => row.map(escapeCsvCell).join(","))
  return [headerLine, ...rowLines].join("\n")
}

/** Trigger a browser download for a CSV string. */
export function downloadCsvFile(csv: string, filename: string): void {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" })
  const url = URL.createObjectURL(blob)
  const link = document.createElement("a")
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}
