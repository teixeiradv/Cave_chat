"use client"

import { ChevronRightIcon, WebhookIcon } from "lucide-react"
import Link from "next/link"
import { useParams } from "next/navigation"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { RouteAccordionShell } from "@/components/route-accordion-shell"
import { CAVECHAT_INTEGRATION_SETTINGS } from "@/features/integrations/cavechat-integrations"
import type { IntegrationSettingsEntry } from "@/features/integrations/settings-registry"

type IntegrationsAccordionShellProps = {
  readonly children?: ReactNode
}

/**
 * DarkChat: as integrações aparecem em blocos com título. Um slug que não
 * esteja em nenhum bloco cai em "Outras", para nada sumir da lista.
 */
const INTEGRATION_GROUPS: { title: string; slugs: readonly string[] }[] = [
  {
    title: "Inteligência artificial",
    slugs: [
      "openai",
      "claude",
      "gemini",
      "deepseek",
      "openrouter",
      "openai-compatible",
      "muse",
      "decision-connections",
    ],
  },
  {
    title: "Marketing e dados",
    slugs: ["google-sheets", "facebook-ads", "google-ads", "make"],
  },
  {
    title: "Desenvolvedores",
    slugs: ["workspace-token", "chatbotx-mcp"],
  },
]

const DEVELOPERS_GROUP = "Desenvolvedores"

/** Integrations settings list — see `RouteAccordionShell` for navigation shape. */
export function IntegrationsAccordionShell({
  children,
}: IntegrationsAccordionShellProps) {
  const t = useTranslations()
  const params = useParams<{ workspaceId: string }>()
  const basePath = `/space/${params.workspaceId}/settings/integrations`

  const bySlug = new Map(
    CAVECHAT_INTEGRATION_SETTINGS.map((entry) => [entry.slug, entry]),
  )
  const grouped = new Set(INTEGRATION_GROUPS.flatMap((g) => g.slugs))
  const groups = [
    ...INTEGRATION_GROUPS.map((group) => ({
      title: group.title,
      entries: group.slugs
        .map((slug) => bySlug.get(slug))
        .filter((entry): entry is IntegrationSettingsEntry => Boolean(entry)),
    })),
    {
      title: "Outras",
      entries: CAVECHAT_INTEGRATION_SETTINGS.filter(
        (entry) => !grouped.has(entry.slug),
      ),
    },
  ].filter(
    (group) => group.entries.length > 0 || group.title === DEVELOPERS_GROUP,
  )

  return (
    <div className="flex flex-col gap-6">
      {groups.map((group) => (
        <section className="flex flex-col gap-2" key={group.title}>
          <h2 className="px-1 font-semibold text-sm">{group.title}</h2>
          <div className="overflow-hidden rounded-lg border">
            <RouteAccordionShell
              basePath={basePath}
              items={group.entries.map((integration) => ({
                value: integration.slug,
                label: (
                  <div className="flex items-center gap-2">
                    <integration.icon size={24} />
                    {/* A marca ChatbotX aparece como DarkChat (ex.: "DarkChat MCP"). */}
                    {t(integration.titleKey as Parameters<typeof t>[0]).replace(
                      /ChatbotX/g,
                      "DarkChat",
                    )}
                  </div>
                ),
              }))}
            >
              {children}
            </RouteAccordionShell>
            {group.title === DEVELOPERS_GROUP && (
              <Link
                className="flex items-center gap-2 border-t px-4 py-4 font-medium text-sm transition-colors hover:bg-muted"
                href={`/space/${params.workspaceId}/webhooks`}
              >
                <WebhookIcon className="size-6" />
                Webhooks
                <ChevronRightIcon className="ms-auto size-4 text-muted-foreground" />
              </Link>
            )}
          </div>
        </section>
      ))}
    </div>
  )
}
