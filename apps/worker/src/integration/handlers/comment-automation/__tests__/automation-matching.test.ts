import { describe, expect, test } from "vitest"
import {
  isPostClaimedBySpecificAutomation,
  matchKeywords,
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
