"use client"

import { ContactsDashboard } from "@chatbotx.io/analytics-nextjs/components/contacts-dashboard"
import { ConversationsDashboard } from "@chatbotx.io/analytics-nextjs/components/conversations-dashboard"
import type { ComponentProps } from "react"

/**
 * The viewer's IANA timezone. The dashboards bucket their days in it and the
 * date filter builds its ranges in the browser, so the two must agree. Read
 * on the server (as these pages used to), it is the *server's* timezone — UTC
 * in production — and every Brazilian user saw days cut at 21:00 and a
 * "today" that ended three hours early.
 *
 * The analysis store is created again on the client and only fetches from an
 * effect, so the value read during the server render is never used.
 */
const browserTimezone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

type ContactsDashboardClientProps = Omit<
  ComponentProps<typeof ContactsDashboard>,
  "defaultSearchParams"
> & { workspaceId: string }

type ConversationsDashboardClientProps = Omit<
  ComponentProps<typeof ConversationsDashboard>,
  "defaultSearchParams"
> & { workspaceId: string }

export function ContactsDashboardClient({
  workspaceId,
  ...props
}: ContactsDashboardClientProps) {
  return (
    <ContactsDashboard
      {...props}
      defaultSearchParams={{ workspaceId, timezone: browserTimezone() }}
    />
  )
}

export function ConversationsDashboardClient({
  workspaceId,
  ...props
}: ConversationsDashboardClientProps) {
  return (
    <ConversationsDashboard
      {...props}
      defaultSearchParams={{ workspaceId, timezone: browserTimezone() }}
    />
  )
}
