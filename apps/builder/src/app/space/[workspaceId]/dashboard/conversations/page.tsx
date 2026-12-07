import { inboxService } from "@chatbotx.io/business"
import { getIdFromParams } from "@chatbotx.io/utils"
import { notFound } from "next/navigation"
import { AnalyticsChannelFilter } from "@/features/analytics/components/analytics-channel-filter"
import { AnalyticsNav } from "@/features/analytics/components/analytics-nav"
import { ConversationsDashboardClient } from "@/features/analytics/components/browser-timezone-dashboards"
import { resolveAdsDashboardChannels } from "@/features/analytics/lib/ads-dashboard-channels"
import { resolveGoogleAdsDashboardEntry } from "@/features/analytics/lib/google-ads-dashboard-entry"
import { hasWorkspacePermission } from "@/lib/auth/permission-routes"
import { getCurrentUserAndTargetWorkspace } from "@/lib/auth/utils"

export default async function ConversationsAnalyticsPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>
}) {
  const workspaceId = getIdFromParams(await params, "workspaceId")
  if (!workspaceId) {
    return notFound()
  }

  const userAndWorkspace = await getCurrentUserAndTargetWorkspace(workspaceId)
  if (
    !(
      userAndWorkspace &&
      hasWorkspacePermission(
        userAndWorkspace.targetWorkspaceMember.permissions,
        "analytics",
      )
    )
  ) {
    return notFound()
  }

  const { targetWorkspace } = userAndWorkspace
  const isSuperAdmin = hasWorkspacePermission(
    userAndWorkspace.targetWorkspaceMember.permissions,
    "superAdmin",
  )
  const [adsChannels, showGoogleAds, filterInboxes] = await Promise.all([
    resolveAdsDashboardChannels({ workspaceId, isSuperAdmin }),
    resolveGoogleAdsDashboardEntry({ workspaceId, isSuperAdmin }),
    inboxService.listAnalyticsFilterOptions(workspaceId),
  ])

  return (
    <div className="flex flex-col gap-4">
      <ConversationsDashboardClient
        channelFilter={<AnalyticsChannelFilter options={filterInboxes} />}
        nav={
          <AnalyticsNav
            adsChannels={adsChannels}
            showGoogleAds={showGoogleAds}
          />
        }
        workspaceCreatedAt={targetWorkspace.createdAt}
        workspaceId={workspaceId}
      />
    </div>
  )
}
