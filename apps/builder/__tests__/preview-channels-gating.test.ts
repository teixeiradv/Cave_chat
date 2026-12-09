// @vitest-environment node

import { CREATABLE_CHANNELS } from "@chatbotx.io/database/partials"
import { beforeEach, describe, expect, test, vi } from "vitest"

// ---------------------------------------------------------------------------
// Threads was released to everyone once Meta approved the Threads API, so no
// channel sits behind the preview allowlist any more: every user — allowlisted
// or not — gets the full channel list and every Tools card. The allowlist
// mechanism stays in place for the next channel awaiting provider approval.
//
// CaveChat: the channels the CaveChat does not offer (CAVECHAT_HIDDEN_CHANNELS,
// Threads among them) leave the list for everyone, allowlist included.
// ---------------------------------------------------------------------------

const { mockGetCurrentUser } = vi.hoisted(() => ({
  mockGetCurrentUser: vi.fn(),
}))

vi.mock("@/lib/auth/utils", () => ({
  getCurrentUser: mockGetCurrentUser,
}))

const { PREVIEW_CHANNELS, canSeePreviewChannels, filterPreviewChannels } =
  await import("../src/lib/workspace/preview-channels")
const { CAVECHAT_HIDDEN_CHANNELS } = await import(
  "../src/lib/workspace/cavechat-channels"
)

const CAVECHAT_OFFERED_CHANNELS = CREATABLE_CHANNELS.filter(
  (channel) => !CAVECHAT_HIDDEN_CHANNELS.includes(channel),
)
const { TOOLS_CONFIG, canShowPreviewTool } = await import(
  "../src/features/tools/tools-list"
)

const signInAs = (email: string | null) => {
  mockGetCurrentUser.mockResolvedValue(email ? { email } : null)
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("preview channels", () => {
  test("no channel is pending approval", () => {
    expect(PREVIEW_CHANNELS).toEqual([])
  })

  test("a regular user sees every channel the CaveChat offers", async () => {
    signInAs("member@example.com")

    await expect(filterPreviewChannels(CREATABLE_CHANNELS)).resolves.toEqual(
      CAVECHAT_OFFERED_CHANNELS,
    )
    expect(CAVECHAT_OFFERED_CHANNELS).toEqual(
      expect.arrayContaining(["whatsapp", "messenger", "instagram", "tiktok"]),
    )
  })

  test("an anonymous request still sees the offered channels", async () => {
    signInAs(null)

    expect(await canSeePreviewChannels()).toBe(false)
    await expect(filterPreviewChannels(["instagram"])).resolves.toEqual([
      "instagram",
    ])
  })

  test("the CaveChat hidden channels leave the list, allowlist included", async () => {
    signInAs("support@ahachat.com")

    expect(await canSeePreviewChannels()).toBe(true)
    await expect(
      filterPreviewChannels(["threads", "telegram", "zalo", "api", "whatsapp"]),
    ).resolves.toEqual(["whatsapp"])
  })

  test("the allowlist match ignores case and surrounding space", async () => {
    signInAs("  Support@AhaChat.com ")

    await expect(canSeePreviewChannels()).resolves.toBe(true)
  })

  test("filtering leaves the caller's array untouched", async () => {
    signInAs("member@example.com")
    const input = [...CREATABLE_CHANNELS]

    await filterPreviewChannels(input)

    expect(input).toEqual([...CREATABLE_CHANNELS])
  })
})

describe("tool cards", () => {
  test("the threads-comment card is listed", () => {
    expect(TOOLS_CONFIG.map((config) => config.id)).toContain("threads-comment")
  })

  test("no card is previewOnly", () => {
    const previewCards = TOOLS_CONFIG.filter(
      (config) => "previewOnly" in config,
    ).map((config) => config.id)

    expect(previewCards).toEqual([])
  })

  test("canShowPreviewTool still gates flagged cards", () => {
    expect(canShowPreviewTool(true, false)).toBe(false)
    expect(canShowPreviewTool(true, true)).toBe(true)
    expect(canShowPreviewTool(false, false)).toBe(true)
  })
})
