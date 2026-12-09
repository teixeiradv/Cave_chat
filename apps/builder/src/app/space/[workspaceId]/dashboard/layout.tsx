import { flowRepository } from "@chatbotx.io/database/repositories"
import { getIdFromParams } from "@chatbotx.io/utils"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { isCloud } from "@/env"
import { InboxCardList } from "@/features/inboxes/components/inbox-card-list"
import { listInboxes } from "@/features/inboxes/queries"
import {
  GettingStartedChecklist,
  hasPendingGettingStartedSteps,
} from "@/features/workspaces/components/getting-started-checklist"
import { hasWorkspacePermission } from "@/lib/auth/permission-routes"
import { enforcePasswordCurrent } from "@/lib/auth/require-password-current"
import { getCurrentUserAndTargetWorkspace } from "@/lib/auth/utils"
import { getWorkspaceBlockStateForRender } from "@/lib/workspace-quota"

type DashboardLayoutProps = {
  children: ReactNode
  params: Promise<{ workspaceId: string }>
}

export default async function DashboardLayout({
  children,
  params,
}: DashboardLayoutProps) {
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
  enforcePasswordCurrent(userAndWorkspace.user)

  const cloud = isCloud()
  const { targetWorkspace } = userAndWorkspace
  const permissions = userAndWorkspace.targetWorkspaceMember.permissions
  // DarkChat "Primeiros passos": only for members who can act on the steps.
  const showGettingStarted = hasWorkspacePermission(permissions, "flows")
  const [inboxesResult, { blocked, blockReason }, flowCount, hasActiveFlow] =
    await Promise.all([
      listInboxes({ workspaceId, includes: ["integration"] }),
      getWorkspaceBlockStateForRender(targetWorkspace.ownerId),
      showGettingStarted
        ? flowRepository.count({ workspaceId }).catch(() => null)
        : null,
      showGettingStarted
        ? flowRepository.hasPublishedActive({ workspaceId }).catch(() => null)
        : null,
    ])
  const inboxes = inboxesResult.data.filter((inbox) => inbox.channel !== "smtp")
  const isSuperAdmin = hasWorkspacePermission(
    userAndWorkspace.targetWorkspaceMember.permissions,
    "superAdmin",
  )

  // A failed count query only hides the card; it never breaks the dashboard.
  const gettingStarted =
    showGettingStarted && flowCount !== null && hasActiveFlow !== null
      ? {
          instagramConnected: inboxes.some(
            (inbox) => inbox.channel === "instagram",
          ),
          hasFlow: flowCount > 0,
          hasActiveFlow,
        }
      : null

  return (
    <div className="flex flex-col gap-4">
      {gettingStarted && hasPendingGettingStartedSteps(gettingStarted) ? (
        <GettingStartedChecklist
          state={gettingStarted}
          workspaceId={workspaceId}
        />
      ) : null}
      {/* Inbox cards are shared across all Analytics sub-pages and stay
          full-width above each page's filter bar and content. */}
      <InboxCardList
        allowAddNew={isSuperAdmin}
        blocked={cloud && blocked}
        inboxes={inboxes}
        reason={cloud ? blockReason : null}
        workspaceId={workspaceId}
      />
      {children}
    </div>
  )
}
