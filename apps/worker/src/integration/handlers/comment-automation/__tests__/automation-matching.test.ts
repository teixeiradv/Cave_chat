import { describe, expect, test } from "vitest"
import {
  isPostClaimedBySpecificAutomation,
  isWithinContingencyWarmup,
  matchKeywords,
  selectCommentOwner,
} from "../automation-matching"

describe("matchKeywords ignores accents and case", () => {
  test.each([
    ["café"],
    ["CAFÉ"],
    ["cafe"],
  ])("contain: cafe matches a comment that says %s", (word) => {
    expect(
      matchKeywords({ type: "contain", value: ["cafe"] }, [], `Quiero ${word}`),
    ).toBe(true)
  })
  test("equal: café matches a comment that says cafe", () => {
    expect(matchKeywords({ type: "equal", value: ["café"] }, [], "cafe")).toBe(
      true,
    )
  })
  test("excluded keywords are accent-insensitive too", () => {
    expect(
      matchKeywords({ type: "all", value: [] }, ["promoción"], "PROMOCION ya"),
    ).toBe(false)
  })
  test("Vietnamese typed without diacritics matches, including đ", () => {
    expect(
      matchKeywords({ type: "contain", value: ["giá"] }, [], "gia bao nhieu"),
    ).toBe(true)
    expect(
      matchKeywords({ type: "contain", value: ["dat hang"] }, [], "Đặt hàng"),
    ).toBe(true)
  })
  test("a keyword made of non-accent symbols is not normalized away", () => {
    expect(matchKeywords({ type: "contain", value: ["^^"] }, [], "hello")).toBe(
      false,
    )
    expect(matchKeywords({ type: "all", value: [] }, ["^^"], "hello")).toBe(
      true,
    )
  })
  test("marks outside the Latin combining-accent block are kept", () => {
    expect(matchKeywords({ type: "equal", value: ["ガ"] }, [], "カ")).toBe(
      false,
    )
  })
})

describe("contingency: a post with a specific automation has an owner", () => {
  const fallback = { id: "f", post: { type: "all" as const, value: [] } }
  const specific = {
    id: "s",
    post: { type: "postIds" as const, value: ["post-a"] },
  }
  const anyPost = { id: "x", post: { type: "all" as const, value: [] } }

  test("steps aside on a post another automation targets specifically", () => {
    expect(
      isPostClaimedBySpecificAutomation([fallback, specific], "f", "post-a"),
    ).toBe(true)
  })
  test("answers on a post nobody targets specifically", () => {
    expect(
      isPostClaimedBySpecificAutomation([fallback, specific], "f", "post-b"),
    ).toBe(false)
  })
  test("another any-post automation does not claim the post", () => {
    expect(
      isPostClaimedBySpecificAutomation([fallback, anyPost], "f", "post-a"),
    ).toBe(false)
  })
  test("a paused specific automation is not in the list, so the post is free", () => {
    expect(isPostClaimedBySpecificAutomation([fallback], "f", "post-a")).toBe(
      false,
    )
  })
})

describe("contingency waits 20 min after the post is published", () => {
  const publishedAt = new Date("2026-12-09T12:00:00Z")
  const at = (minutes: number) =>
    new Date(publishedAt.getTime() + minutes * 60 * 1000)

  test("silent for a comment 5 min after the post", () => {
    expect(isWithinContingencyWarmup(publishedAt, at(5))).toBe(true)
  })
  test("silent up to just before 20 min", () => {
    expect(isWithinContingencyWarmup(publishedAt, at(19.9))).toBe(true)
  })
  test("answers from 20 min on", () => {
    expect(isWithinContingencyWarmup(publishedAt, at(20))).toBe(false)
    expect(isWithinContingencyWarmup(publishedAt, at(600))).toBe(false)
  })
  test("an unknown publish time never blocks", () => {
    expect(isWithinContingencyWarmup(null, at(1))).toBe(false)
  })
})

describe("one automation answers each comment (post owner)", () => {
  const make = (
    id: string,
    createdAt: string,
    post: { type: "all" | "postIds" | "live"; value: string[] },
    fallback = false,
  ) => ({ id, createdAt, post, options: { fallback } })

  const anyOld = make("any-old", "2026-11-01T00:00:00Z", {
    type: "all",
    value: [],
  })
  const contingency = make(
    "cont",
    "2026-10-01T00:00:00Z",
    { type: "all", value: [] },
    true,
  )
  const specificLate = make("spec-late", "2026-12-09T10:00:00Z", {
    type: "postIds",
    value: ["p1"],
  })
  const specificEarly = make("spec-early", "2026-12-08T10:00:00Z", {
    type: "postIds",
    value: ["p1", "p2"],
  })

  test("a specific automation beats any-post and contingency ones", () => {
    expect(
      selectCommentOwner([anyOld, contingency, specificLate], "p1", false)?.id,
    ).toBe("spec-late")
  })
  test("between specific automations, the first created wins", () => {
    expect(
      selectCommentOwner([specificLate, specificEarly], "p1", false)?.id,
    ).toBe("spec-early")
  })
  test("without a specific one, the first any-post automation wins", () => {
    expect(selectCommentOwner([contingency, anyOld], "p9", false)?.id).toBe(
      "any-old",
    )
  })
  test("the contingency answers only when nothing else covers the post", () => {
    expect(
      selectCommentOwner([contingency, specificEarly], "p9", false)?.id,
    ).toBe("cont")
  })
  test("no automation covering the post means no owner", () => {
    expect(selectCommentOwner([specificEarly], "p9", false)).toBeNull()
  })
})
