import {
  and,
  type DatabaseClient,
  db,
  eq,
  gte,
  inArray,
  sql,
} from "../../client"
import {
  commentAutomationEventModel,
  commentAutomationModel,
} from "../../schema"

/**
 * DarkChat: per-flow usage for the flows list, from the comment automations
 * that start each flow (`privateReply = {type:"flow", value:<flowId>}`).
 * - activations: comments that triggered the automation (one per comment, so
 *   the same person commenting twice counts twice);
 * - contacts: distinct contacts behind those comments.
 * Both counted from `since` (the flows list passes the start of the month).
 */
export const flowRunStatsRepository = {
  async countByFlowIds(
    input: { workspaceId: string; flowIds: string[]; since: Date },
    tx: DatabaseClient = db,
  ): Promise<{ flowId: string; activations: number; contacts: number }[]> {
    if (input.flowIds.length === 0) {
      return []
    }
    const flowId = sql<string>`${commentAutomationModel.privateReply}->>'value'`
    return await tx
      .select({
        flowId,
        activations: sql<number>`count(distinct (${commentAutomationEventModel.automationId}, ${commentAutomationEventModel.commentId}))::int`,
        contacts: sql<number>`count(distinct ${commentAutomationEventModel.contactId})::int`,
      })
      .from(commentAutomationEventModel)
      .innerJoin(
        commentAutomationModel,
        eq(commentAutomationModel.id, commentAutomationEventModel.automationId),
      )
      .where(
        and(
          eq(commentAutomationEventModel.workspaceId, input.workspaceId),
          eq(commentAutomationModel.workspaceId, input.workspaceId),
          gte(commentAutomationEventModel.occurredAt, input.since),
          sql`${commentAutomationModel.privateReply}->>'type' = 'flow'`,
          inArray(flowId, input.flowIds),
        ),
      )
      .groupBy(flowId)
  },
}
