"use client"

import type { ChannelType } from "@chatbotx.io/database/partials"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@chatbotx.io/ui/components/ui/collapsible"
import { ChevronDownIcon } from "lucide-react"
import { useParams, useSelectedLayoutSegment } from "next/navigation"
import { type ReactNode, useEffect, useState } from "react"
import { RouteAccordionShell } from "@/components/route-accordion-shell"
import { InboxIcon } from "@/features/inboxes/components/inbox-icon"

type ChannelsAccordionShellProps = {
  readonly children?: ReactNode
  /**
   * Channels to render an accordion row for. Already filtered to what the
   * workspace's platform admin / white-label owner allows to be *managed*
   * here, unioned with channels the workspace already has connected inboxes
   * for (grandfathering) — computed server-side in `layout.tsx` via
   * `resolveVisibleChannels`.
   */
  readonly visibleChannels: ChannelType[]
}

/** DarkChat: o time usa o Instagram — ele vem primeiro, em destaque. */
const PRIMARY_CHANNEL: ChannelType = "instagram"

/**
 * Channels settings list — see `RouteAccordionShell` for navigation shape.
 *
 * DarkChat: Instagram fica sozinho no topo como "Canal principal" (a página
 * /settings/channels abre direto nele); os demais canais ficam num bloco
 * "Outros canais" recolhido, que só abre sozinho quando um deles está aberto.
 */
export function ChannelsAccordionShell({
  children,
  visibleChannels,
}: ChannelsAccordionShellProps) {
  const params = useParams<{ workspaceId: string }>()
  const activeSegment = useSelectedLayoutSegment()
  const basePath = `/space/${params.workspaceId}/settings/channels`

  const hasPrimary = visibleChannels.includes(PRIMARY_CHANNEL)
  const others = visibleChannels.filter((c) => c !== PRIMARY_CHANNEL)
  const activeIsOther = others.some((c) => c === activeSegment)

  const [othersOpen, setOthersOpen] = useState(activeIsOther)
  useEffect(() => {
    if (activeIsOther) {
      setOthersOpen(true)
    }
  }, [activeIsOther])

  const toItems = (channels: ChannelType[]) =>
    channels.map((channel) => ({
      value: channel,
      label: <InboxIcon channel={channel} />,
    }))

  if (!hasPrimary) {
    return (
      <RouteAccordionShell basePath={basePath} items={toItems(others)}>
        {children}
      </RouteAccordionShell>
    )
  }

  return (
    <div className="flex flex-col gap-6">
      <section className="flex flex-col gap-2">
        <div className="flex items-center gap-2 px-1">
          <h2 className="font-semibold text-sm">Canal principal</h2>
          <span className="rounded-full bg-primary/10 px-2 py-0.5 font-medium text-[11px] text-primary">
            Usado pelo time
          </span>
        </div>
        <div className="overflow-hidden rounded-lg border-2 border-primary/40">
          <RouteAccordionShell
            basePath={basePath}
            items={toItems([PRIMARY_CHANNEL])}
          >
            {children}
          </RouteAccordionShell>
        </div>
      </section>

      {others.length > 0 && (
        <Collapsible onOpenChange={setOthersOpen} open={othersOpen}>
          <CollapsibleTrigger className="group flex w-full items-center gap-2 px-1 text-start font-semibold text-muted-foreground text-sm hover:text-foreground">
            Outros canais
            <span className="font-normal text-xs">({others.length})</span>
            <ChevronDownIcon className="ms-auto size-4 transition-transform group-data-[panel-open]:rotate-180" />
          </CollapsibleTrigger>
          <CollapsibleContent className="pt-2">
            <div className="overflow-hidden rounded-lg border">
              <RouteAccordionShell basePath={basePath} items={toItems(others)}>
                {children}
              </RouteAccordionShell>
            </div>
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  )
}
