import { endOfToday, startOfToday, subDays } from "date-fns"
import { describe, expect, test, vi } from "vitest"
import { createAnalysisStore } from "../src/provider/analysis-store"
import type { AnalyticsApi } from "../src/provider/analytics-api-context"
import {
  bucketDayKey,
  formatTimeRangeDate,
  toBucketDate,
} from "../src/utils/date-format"

// ---------------------------------------------------------------------------
// The analytics API sends each day bucket as that calendar day's UTC midnight.
// Read in local time, that instant is the previous day anywhere west of
// Greenwich, so every Brazilian user saw each bar one day early. These
// assertions hold in any process timezone: the calendar day must come from
// the UTC fields.
// ---------------------------------------------------------------------------

describe("toBucketDate", () => {
  test("reads a UTC-midnight bucket as that calendar day", () => {
    const date = toBucketDate(new Date("2026-12-07T00:00:00.000Z"))

    expect(date?.getFullYear()).toBe(2026)
    expect(date?.getMonth()).toBe(11)
    expect(date?.getDate()).toBe(7)
  })

  test("accepts the ISO string the API may serialize the bucket to", () => {
    expect(bucketDayKey("2026-12-07T00:00:00.000Z")).toBe("2026-12-07")
  })

  test("keeps a YYYY-MM-DD key as the same calendar day", () => {
    expect(bucketDayKey("2026-12-07")).toBe("2026-12-07")
  })

  test("leaves a real instant (not at UTC midnight) untouched", () => {
    const instant = new Date("2026-12-07T15:30:00.000Z")

    expect(toBucketDate(instant)?.getTime()).toBe(instant.getTime())
  })

  test("returns null for missing or invalid input", () => {
    expect(toBucketDate(null)).toBeNull()
    expect(toBucketDate("not a date")).toBeNull()
    expect(bucketDayKey(undefined)).toBe("")
  })
})

describe("formatTimeRangeDate", () => {
  test("labels a UTC-midnight day bucket with its own day", () => {
    const label = formatTimeRangeDate(
      new Date("2026-12-07T00:00:00.000Z"),
      new Date(2026, 11, 1),
      new Date(2026, 11, 7, 23, 59, 59),
      "pt-BR",
    )

    expect(label).toBe(
      new Intl.DateTimeFormat("pt-BR", {
        day: "numeric",
        month: "short",
      }).format(new Date(2026, 11, 7)),
    )
  })

  test("labels a UTC-midnight month bucket with its own month", () => {
    const label = formatTimeRangeDate(
      new Date("2026-12-01T00:00:00.000Z"),
      new Date(2026, 5, 1),
      new Date(2026, 11, 31),
      "pt-BR",
    )

    expect(label).toBe(
      new Intl.DateTimeFormat("pt-BR", {
        month: "short",
        year: "numeric",
      }).format(new Date(2026, 11, 1)),
    )
  })
})

describe("analysis store default range", () => {
  test('matches the filter\'s "Last 7 days": today and the 6 days before it', () => {
    const store = createAnalysisStore({
      api: {} as AnalyticsApi,
      type: "contacts",
      defaultSearchParams: { workspaceId: "ws-1" },
    })

    const { from, to } = store.getState()
    expect(from).toEqual(subDays(startOfToday(), 6))
    expect(to).toEqual(endOfToday())
  })

  test("a range passed in still wins over the default", () => {
    const from = new Date("2026-08-01T00:00:00.000Z")
    const to = new Date("2026-08-10T00:00:00.000Z")

    const store = createAnalysisStore({
      api: { contactsCountAnalyticsAPI: vi.fn() } as unknown as AnalyticsApi,
      type: "contacts",
      defaultSearchParams: { workspaceId: "ws-1" },
      from,
      to,
    })

    expect(store.getState().from).toEqual(from)
    expect(store.getState().to).toEqual(to)
  })
})
