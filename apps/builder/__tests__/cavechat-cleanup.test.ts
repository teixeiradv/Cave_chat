// @vitest-environment node

import { stepTypes } from "@chatbotx.io/flow-config"
import { describe, expect, test } from "vitest"
import {
  parseWorkspacePath,
  SECTION_TABS,
  SECTION_TITLES,
  SETTINGS_PAGE_TITLES,
} from "@/components/workspace-sections"
import {
  CAVECHAT_HIDDEN_INTEGRATION_SLUGS,
  CAVECHAT_INTEGRATION_SETTINGS,
} from "@/features/integrations/cavechat-integrations"
import { INTEGRATION_SETTINGS_REGISTRY } from "@/features/integrations/settings-registry"
import { cavechatPerformActionMenus } from "../src/features/flows/react-flow/nodes/perform-action/cavechat-menu"
import { performActionMenus } from "../src/features/flows/react-flow/nodes/perform-action/menu"
import type { TranslationFn } from "../src/features/flows/react-flow/nodes/types"

// ---------------------------------------------------------------------------
// CaveChat cleanup: what came from the ChatbotX base and the CaveChat does not
// use leaves the menus. The pages themselves still exist.
// ---------------------------------------------------------------------------

const segments = (tabs: { segment: string }[]) => tabs.map((tab) => tab.segment)

describe("section tabs", () => {
  test("Leads has no Campanhas", () => {
    expect(segments(SECTION_TABS.leads)).toEqual([
      "inbox",
      "contacts",
      "pipelines",
      "calls",
    ])
  })

  test("Automações keeps only Fluxos and Respostas automáticas", () => {
    expect(segments(SECTION_TABS.automations)).toEqual([
      "flows",
      "automated-responses",
    ])
  })

  test("there is no Assistente section", () => {
    expect(Object.values(SECTION_TITLES)).not.toContain("Assistente")
    expect(parseWorkspacePath("/space/1/ai-agents")?.section).toBeNull()
  })

  test("Webhooks is a settings page, not an Automações tab", () => {
    expect(parseWorkspacePath("/space/1/webhooks")?.section).toBe("settings")
    expect(SETTINGS_PAGE_TITLES.webhooks).toBe("Webhooks")
  })
})

describe('flow "Outras ações" menu', () => {
  const t = ((key: string) => key) as TranslationFn
  const labels = cavechatPerformActionMenus(t).map((item) => item.label)

  test("drops the Campanha, Sequência and e-mail action groups", () => {
    expect(labels).not.toContain("flows.actions.broadcastActions")
    expect(labels).not.toContain("flows.actions.sequenceActions")
    expect(labels).not.toContain("flows.actions.emailActions")
  })

  test("keeps every other group, in the upstream order", () => {
    const hidden = new Set([
      "flows.actions.broadcastActions",
      "flows.actions.sequenceActions",
      "flows.actions.emailActions",
    ])
    expect(labels).toEqual(
      performActionMenus(t)
        .map((item) => item.label)
        .filter((label) => !hidden.has(label)),
    )
    expect(labels).toContain("flows.actions.contactActions")
  })

  test("contact actions still offer tags and custom fields", () => {
    const contactActions = cavechatPerformActionMenus(t).find(
      (item) => item.label === "flows.actions.contactActions",
    )
    expect(contactActions?.children?.map((item) => item.stepType)).toEqual(
      expect.arrayContaining([
        stepTypes.enum.addContactTag,
        stepTypes.enum.setCustomField,
      ]),
    )
  })
})

describe("Configurações › Integrações", () => {
  const slugs = CAVECHAT_INTEGRATION_SETTINGS.map((item) => item.slug)

  test("drops the e-mail marketing and payment integrations", () => {
    for (const slug of CAVECHAT_HIDDEN_INTEGRATION_SLUGS) {
      expect(slugs).not.toContain(slug)
    }
  })

  test("every hidden slug is a real registry entry", () => {
    const registry = INTEGRATION_SETTINGS_REGISTRY.map((item) => item.slug)
    for (const slug of CAVECHAT_HIDDEN_INTEGRATION_SLUGS) {
      expect(registry).toContain(slug)
    }
  })

  test("keeps the API token, AI providers, Google Sheets and ads", () => {
    expect(slugs).toEqual(
      expect.arrayContaining([
        "workspace-token",
        "openai",
        "google-sheets",
        "facebook-ads",
        "google-ads",
      ]),
    )
  })
})
