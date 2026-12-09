import { differenceInDays } from "date-fns"

type DateInput = Date | string | number | null | undefined

const DATE_ONLY_KEY = /^(\d{4})-(\d{2})-(\d{2})$/

function toValidDate(value: DateInput): Date | null {
  if (value === null || value === undefined || value === "") {
    return null
  }

  if (typeof value === "string") {
    // A bucket key (`YYYY-MM-DD`) is a calendar day the SERVER already resolved
    // in the viewer's timezone, so it must be read as a local day. `new Date()`
    // parses it as UTC midnight instead, which renders as the previous day —
    // and, for a monthly bucket (`YYYY-MM-01`), as the previous MONTH — west of
    // Greenwich.
    const parts = DATE_ONLY_KEY.exec(value)
    if (parts) {
      return new Date(Number(parts[1]), Number(parts[2]) - 1, Number(parts[3]))
    }
  }

  const date = value instanceof Date ? value : new Date(value)
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * The calendar day an analytics bucket stands for, as a local `Date`.
 *
 * The analytics API sends a day/month bucket as that calendar day's UTC
 * midnight (the SQL buckets with `AT TIME ZONE tz AT TIME ZONE 'UTC'`, and the
 * zero-filled days from `iterateTzDays` match them). Read with local getters,
 * that instant falls on the previous day anywhere west of Greenwich — every
 * Brazilian user saw each bar one day early — so a UTC-midnight value is read
 * with UTC getters instead. `YYYY-MM-DD` keys are calendar days already; any
 * other instant is kept as it is.
 */
export function toBucketDate(value: DateInput): Date | null {
  const date = toValidDate(value)
  if (!date || (typeof value === "string" && DATE_ONLY_KEY.test(value))) {
    return date
  }

  const isUtcMidnight =
    date.getUTCHours() === 0 &&
    date.getUTCMinutes() === 0 &&
    date.getUTCSeconds() === 0 &&
    date.getUTCMilliseconds() === 0
  if (!isUtcMidnight) {
    return date
  }

  return new Date(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
}

/** `yyyy-MM-dd` of the calendar day an analytics bucket stands for. */
export function bucketDayKey(value: DateInput): string {
  const date = toBucketDate(value)
  if (!date) {
    return ""
  }
  const month = String(date.getMonth() + 1).padStart(2, "0")
  const day = String(date.getDate()).padStart(2, "0")
  return `${date.getFullYear()}-${month}-${day}`
}

export function formatShortDate(value: DateInput, locale: string): string {
  const date = toValidDate(value)
  if (!date) {
    return ""
  }

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
  }).format(date)
}

export function formatDateWithYear(value: DateInput, locale: string): string {
  const date = toValidDate(value)
  if (!date) {
    return ""
  }

  return new Intl.DateTimeFormat(locale, {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(date)
}

/** Mirrors `resolveRangeGranularity` in `@chatbotx.io/analytics`: past 60 days
 * a series is bucketed by month, so its labels must name months, not days. */
function isMonthlyRange(fromValue: DateInput, toValue: DateInput): boolean {
  const from = toValidDate(fromValue)
  const to = toValidDate(toValue)
  return !!from && !!to && differenceInDays(to, from) > 60
}

export function formatTimeRangeDate(
  value: DateInput,
  fromValue: DateInput,
  toValue: DateInput,
  locale: string,
): string {
  const date = toBucketDate(value)
  if (!date) {
    return ""
  }

  if (isMonthlyRange(fromValue, toValue)) {
    return new Intl.DateTimeFormat(locale, {
      month: "short",
      year: "numeric",
    }).format(date)
  }

  return formatShortDate(date, locale)
}

/**
 * `formatTimeRangeDate` for a table cell, which always names the year — a
 * dashboard whose range is now unbounded can list days from several years in
 * one series.
 */
export function formatTimeRangeDateWithYear(
  value: DateInput,
  fromValue: DateInput,
  toValue: DateInput,
  locale: string,
): string {
  const date = toBucketDate(value)
  if (!date) {
    return ""
  }

  if (isMonthlyRange(fromValue, toValue)) {
    return new Intl.DateTimeFormat(locale, {
      month: "short",
      year: "numeric",
    }).format(date)
  }

  return formatDateWithYear(date, locale)
}
