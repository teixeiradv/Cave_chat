import { describe, expect, test } from "vitest"
import {
  fillDailyNewContactsSeries,
  iterateTzDays,
  iterateTzMonths,
} from "../src/lib/time-series"

// A "last 7 days" range picked in a Brazilian browser on 7 Dec 2026:
// 1 Dec 00:00 BRT → 7 Dec 23:59:59.999 BRT.
const FROM_BRT = new Date("2026-12-01T03:00:00.000Z")
const TO_BRT = new Date("2026-12-08T02:59:59.999Z")

describe("iterateTzDays", () => {
  test("yields each calendar day of the timezone once", () => {
    const days = [...iterateTzDays(FROM_BRT, TO_BRT, "America/Sao_Paulo")]

    expect(days.map((day) => day.key)).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
      "2026-12-07",
    ])
  })

  test("dates each day at its UTC midnight, like the SQL buckets", () => {
    const days = [...iterateTzDays(FROM_BRT, TO_BRT, "America/Sao_Paulo")]

    for (const { key, date } of days) {
      expect(date.toISOString()).toBe(`${key}T00:00:00.000Z`)
    }
  })

  test("the same range bucketed in UTC spills into an eighth day", () => {
    // What production did when the page sent the server's timezone (UTC)
    // instead of the viewer's: 7 Dec 21:00-23:59 BRT is 8 Dec in UTC.
    const days = [...iterateTzDays(FROM_BRT, TO_BRT, "UTC")]

    expect(days.map((day) => day.key)).toEqual([
      "2026-12-01",
      "2026-12-02",
      "2026-12-03",
      "2026-12-04",
      "2026-12-05",
      "2026-12-06",
      "2026-12-07",
      "2026-12-08",
    ])
  })

  test("yields nothing when from is after to", () => {
    expect([...iterateTzDays(TO_BRT, FROM_BRT, "UTC")]).toEqual([])
  })
})

describe("iterateTzMonths", () => {
  test("crosses the year boundary, each month at its first UTC midnight", () => {
    const months = [
      ...iterateTzMonths(
        new Date("2026-11-10T12:00:00.000Z"),
        new Date("2027-02-03T12:00:00.000Z"),
        "America/Sao_Paulo",
      ),
    ]

    expect(months.map((month) => month.key)).toEqual([
      "2026-11",
      "2026-12",
      "2027-01",
      "2027-02",
    ])
    for (const { key, date } of months) {
      expect(date.toISOString()).toBe(`${key}-01T00:00:00.000Z`)
    }
  })
})

describe("fillDailyNewContactsSeries", () => {
  test("a filled day and a queried day carry the same timestamp", () => {
    const series = fillDailyNewContactsSeries({
      workspaceId: "ws-1",
      from: FROM_BRT,
      to: TO_BRT,
      timezone: "America/Sao_Paulo",
      // The SQL returns 7 Dec (BRT) as 7 Dec 00:00 UTC.
      raw: [{ date: new Date("2026-12-07T00:00:00.000Z"), count: 3 }],
    })

    expect(series).toHaveLength(7)
    expect(series.at(-1)).toEqual({
      date: new Date("2026-12-07T00:00:00.000Z"),
      count: 3,
    })
    expect(series[0]).toEqual({
      date: new Date("2026-12-01T00:00:00.000Z"),
      count: 0,
    })
  })
})
