import { and, count, type DatabaseClient, db, eq, inArray } from "../../client"
import { UNSCOPED_PARENT_REFERENCE_ID } from "../../partials/contact-activity"
import { contactActivityModel, flowRunModel } from "../../schema"

/**
 * DarkChat: per-flow usage for the flows list.
 * - activations: one `FlowRun` row per real start of the flow (written by the
 *   worker when a run enters the start node), so repeat runs count.
 * - contacts: distinct contacts that ever ran the flow, from the
 *   `ContactActivity` "flowExecuted" rows (one per contact per flow).
 */
export const flowRunStatsRepository = {
  async recordRun(
    input: {
      workspaceId: string
      flowId: string
      flowVersionId: string
      conversationId: string | null
    },
    tx: DatabaseClient = db,
  ): Promise<void> {
    await tx.insert(flowRunModel).values(input)
  },

  async countActivationsByFlowIds(
    input: { workspaceId: string; flowIds: string[] },
    tx: DatabaseClient = db,
  ): Promise<{ flowId: string; total: number }[]> {
    if (input.flowIds.length === 0) {
      return []
    }
    return await tx
      .select({ flowId: flowRunModel.flowId, total: count() })
      .from(flowRunModel)
      .where(
        and(
          inArray(flowRunModel.flowId, input.flowIds),
          eq(flowRunModel.workspaceId, input.workspaceId),
        ),
      )
      .groupBy(flowRunModel.flowId)
  },

  async countContactsByFlowIds(
    input: { workspaceId: string; flowIds: string[] },
    tx: DatabaseClient = db,
  ): Promise<{ flowId: string; total: number }[]> {
    if (input.flowIds.length === 0) {
      return []
    }
    return await tx
      .select({ flowId: contactActivityModel.referenceId, total: count() })
      .from(contactActivityModel)
      .where(
        and(
          eq(contactActivityModel.workspaceId, input.workspaceId),
          eq(contactActivityModel.activityType, "flowExecuted"),
          eq(contactActivityModel.referenceType, "flow"),
          eq(
            contactActivityModel.parentReferenceId,
            UNSCOPED_PARENT_REFERENCE_ID,
          ),
          inArray(contactActivityModel.referenceId, input.flowIds),
        ),
      )
      .groupBy(contactActivityModel.referenceId)
  },
}
