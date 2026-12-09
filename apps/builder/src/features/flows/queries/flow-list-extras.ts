import "server-only"

import { flowListSummaryService } from "@chatbotx.io/business"
import { logger } from "@/lib/log"
import type {
  FlowRunStatsByFlowId,
  FlowStatusCounts,
  FlowTriggersByFlowId,
} from "./flow-list-types"

/**
 * Trigger chips for the listed flows (one batched query per source table, see
 * `flowTriggerLinkRepository`). `null` on failure, so the list shows no chip
 * rather than a false "Sem gatilho". Callers have already passed
 * `requireWorkspacePermission(workspaceId, "flows")`.
 */
export async function listFlowTriggersByFlowIds(
  workspaceId: string,
  flowIds: string[],
): Promise<FlowTriggersByFlowId | null> {
  try {
    return await flowListSummaryService.listTriggersByFlowIds({
      workspaceId,
      flowIds,
    })
  } catch (err) {
    logger.error({ err, workspaceId }, "Failed to load flow triggers")
    return null
  }
}

/**
 * DarkChat: activations and distinct contacts per listed flow. `null` on
 * failure, so the list shows "—" rather than a false zero.
 */
export async function listFlowRunStatsByFlowIds(
  workspaceId: string,
  flowIds: string[],
): Promise<FlowRunStatsByFlowId | null> {
  try {
    return await flowListSummaryService.listRunStatsByFlowIds({
      workspaceId,
      flowIds,
    })
  } catch (err) {
    logger.error({ err, workspaceId }, "Failed to load flow run stats")
    return null
  }
}

/** "12 automações · 4 ativas" for the folder (and name search) being listed. */
export async function countFlowsByStatus(input: {
  workspaceId: string
  folderId: string | null
  name?: string | null
}): Promise<FlowStatusCounts | null> {
  try {
    return await flowListSummaryService.countByStatus(input)
  } catch (err) {
    logger.error(
      { err, workspaceId: input.workspaceId },
      "Failed to count flows",
    )
    return null
  }
}
