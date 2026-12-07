// @vitest-environment node

import { beforeEach, describe, expect, test, vi } from "vitest"

// ---------------------------------------------------------------------------
// The Instagram channel has one platform credential per login: `instagram`
// (Instagram Login) and `instagramFacebook` (Facebook Login). Meta no longer
// offers Instagram Login to new apps, so a platform may only have the Facebook
// one. /channels/create must then still offer Instagram and send the user
// straight to the Facebook login, instead of hiding the channel.
// ---------------------------------------------------------------------------

const { mockResolveForOwner } = vi.hoisted(() => ({
  mockResolveForOwner: vi.fn(),
}))

vi.mock("@/lib/auth/require-workspace-permission", () => ({
  requireWorkspacePermission: vi.fn(async () => undefined),
}))

vi.mock("@/lib/auth/utils", () => ({
  getCurrentUserId: vi.fn(async () => "user-1"),
}))

vi.mock("@/lib/workspace/preview-channels", () => ({
  PREVIEW_CHANNELS: ["threads"],
  canSeePreviewChannels: vi.fn(async () => true),
  filterPreviewChannels: vi.fn(async (channels: string[]) => [...channels]),
}))

vi.mock("@/lib/platform-credential-owner", () => ({
  resolvePlatformOwnerId: vi.fn(async () => "owner-1"),
}))

vi.mock("next/navigation", () => ({
  notFound: vi.fn(() => {
    throw new Error("not found")
  }),
  redirect: vi.fn((url: string) => {
    throw new Error(`redirect:${url}`)
  }),
}))

vi.mock("@chatbotx.io/business", () => ({
  templateInstallIntentService: { clear: vi.fn(async () => undefined) },
  platformCredentialService: { resolveForOwner: mockResolveForOwner },
  tenantService: {
    resolveVisibleChannels: vi.fn(async () => ["instagram", "messenger"]),
  },
}))

vi.mock("@/features/inboxes/components/inbox-select-card", () => ({
  default: () => null,
}))
vi.mock(
  "@/features/integration-instagram/components/instagram-login-select",
  () => ({ InstagramLoginSelect: () => null }),
)
vi.mock("@/features/integration-telegram/components/telegram-connect", () => ({
  TelegramConnect: () => null,
}))
vi.mock("@/features/integration-tiktok/libs/tiktok", () => ({
  generateTiktokRedirectUri: vi.fn(async () => ""),
}))
vi.mock("@/features/integration-webchat/simple-create-webchat", () => ({
  SimpleCreateWebchat: () => null,
}))
vi.mock("@/features/integration-whatsapp/components/whatsapp-create", () => ({
  default: () => null,
}))
vi.mock("@/features/integration-zalo/libs/zalo", () => ({
  generateZaloRedirectUri: vi.fn(async () => ""),
}))

vi.mock("@chatbotx.io/utils", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@chatbotx.io/utils")>()
  return {
    ...actual,
    getIdFromParams: (
      params: Record<string, string | null | undefined>,
      key: string,
    ) => params[key] ?? null,
  }
})

const { default: CreateChannelPage } = await import(
  "../src/app/(no-sidebar)/channels/create/page"
)
const { InstagramLoginSelect } = await import(
  "@/features/integration-instagram/components/instagram-login-select"
)

const credential = { publicConfig: { clientId: "app-1" } }

/** Makes `resolveForOwner` answer only for the given credential types. */
const configure = (types: string[]) => {
  mockResolveForOwner.mockImplementation(async ({ type }: { type: string }) =>
    types.includes(type) ? credential : undefined,
  )
}

const renderPage = (channel?: string) =>
  CreateChannelPage({
    searchParams: Promise.resolve({ channel, workspaceId: "ws-1" }),
  })

describe("channels/create — Instagram logins", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  test("with only the Facebook login, Instagram goes straight to it", async () => {
    configure(["instagramFacebook"])

    await expect(renderPage("instagram")).rejects.toThrow(
      "redirect:/channels/instagram-facebook?workspaceId=ws-1",
    )
  })

  test("with only Instagram Login, Instagram goes straight to it", async () => {
    configure(["instagram"])

    await expect(renderPage("instagram")).rejects.toThrow(
      "redirect:/channels/instagram?workspaceId=ws-1",
    )
  })

  test("with both logins, the picker offers both", async () => {
    configure(["instagram", "instagramFacebook"])

    const result = (await renderPage("instagram")) as {
      type: unknown
      props: { logins: unknown }
    }

    expect(result.type).toBe(InstagramLoginSelect)
    expect(result.props.logins).toEqual({ direct: true, facebook: true })
  })

  test("the channel list counts Instagram as configured with only the Facebook login", async () => {
    configure(["instagramFacebook"])

    const result = (await renderPage()) as {
      props: { configuredChannels: string[] }
    }

    expect(result.props.configuredChannels).toContain("instagram")
  })

  test("without either login, Instagram is not configured", async () => {
    configure(["messenger"])

    const result = (await renderPage()) as {
      props: { configuredChannels: string[] }
    }

    expect(result.props.configuredChannels).toEqual(["messenger"])
  })
})
