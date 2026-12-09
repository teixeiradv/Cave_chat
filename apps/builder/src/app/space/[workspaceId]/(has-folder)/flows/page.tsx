import { folderTypes, rootFolderId } from "@chatbotx.io/database/partials"
import { getIdFromParams } from "@chatbotx.io/utils"
import { notFound } from "next/navigation"
import type { SearchParams } from "nuqs/server"
import { Suspense } from "react"
import { FlowsTable } from "@/features/flows/flows-table"
import { listFlowsRSC } from "@/features/flows/queries"
import {
  countFlowsByStatus,
  listFlowRunStatsByFlowIds,
  listFlowTriggersByFlowIds,
} from "@/features/flows/queries/flow-list-extras"
import { listFlowsSearchParams } from "@/features/flows/schema/query"
import { WithFolderBar } from "@/features/folders/with-folder-bar"
import { requireWorkspacePermission } from "@/lib/auth/require-workspace-permission"

export default async function FlowsPage(props: {
  params: Promise<{ workspaceId: string }>
  searchParams: Promise<SearchParams>
}) {
  const workspaceId = getIdFromParams(await props.params, "workspaceId")
  if (!workspaceId) {
    return notFound()
  }
  await requireWorkspacePermission(workspaceId, "flows")
  const searchParams = await props.searchParams

  const search = await listFlowsSearchParams.parse(searchParams)
  const folderId = search.folderId ?? rootFolderId

  const flowsPromise = listFlowsRSC({
    ...search,
    folderId,
    workspaceId,
  })
  // Triggers need the page's flow ids, so they chain off the list (one
  // batched query per source table); the counts run alongside.
  const promises = Promise.all([
    flowsPromise,
    flowsPromise.then(({ data }) =>
      listFlowTriggersByFlowIds(
        workspaceId,
        data.map((flow) => flow.id),
      ),
    ),
    countFlowsByStatus({ workspaceId, folderId, name: search.name }),
    flowsPromise.then(({ data }) =>
      listFlowRunStatsByFlowIds(
        workspaceId,
        data.map((flow) => flow.id),
      ),
    ),
  ])

  return (
    <WithFolderBar
      folderType={folderTypes.enum.flow}
      searchParams={props.searchParams}
      workspaceId={workspaceId}
    >
      <Suspense>
        <FlowsTable
          folderId={folderId}
          promises={promises}
          workspaceId={workspaceId}
        />
      </Suspense>
    </WithFolderBar>
  )
}
