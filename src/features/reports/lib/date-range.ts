import { endOfDay, startOfDay, startOfMonth, subDays } from "date-fns"

export type DatePreset = "today" | "yesterday" | "7d" | "30d" | "month" | "custom"

/** Resolve start and end Date boundaries for report presets. */
export function resolveReportDateRange(
  preset: DatePreset,
  customFrom?: string,
  customTo?: string
) {
  const now = new Date()
  switch (preset) {
    case "yesterday": {
      const yesterday = subDays(now, 1)
      return { from: startOfDay(yesterday), to: endOfDay(yesterday) }
    }
    case "7d":
      return { from: startOfDay(subDays(now, 6)), to: endOfDay(now) }
    case "30d":
      return { from: startOfDay(subDays(now, 29)), to: endOfDay(now) }
    case "month":
      return { from: startOfMonth(now), to: endOfDay(now) }
    case "custom": {
      const from = customFrom ? startOfDay(new Date(customFrom)) : startOfDay(subDays(now, 6))
      const to = customTo ? endOfDay(new Date(customTo)) : endOfDay(now)
      return { from, to }
    }
    case "today":
    default:
      return { from: startOfDay(now), to: endOfDay(now) }
  }
}
