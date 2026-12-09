import { and, type DatabaseClient, db, eq, inArray, sql } from "../../client"
import {
  automatedResponseModel,
  commentAutomationModel,
  igStoryAutomationModel,
} from "../../schema"

/**
 * The automations that point at a set of flows. A trigger is not part of the
 * flow: comment and story automations run it through their reply jsonb
 * (`{type:"flow", value:<flowId>}`), keyword rules through `flowId`. One query
 * per source table for the whole id set.
 */
export const flowTriggerLinkRepository = {
  async listByFlowIds(
    input: { workspaceId: string; flowIds: string[] },
    tx: DatabaseClient = db,
  ) {
    if (input.flowIds.length === 0) {
      return { comments: [], stories: [], keywordRules: [] }
    }
    const commentFlowId = sql<
      string | null
    >`${commentAutomationModel.privateReply}->>'value'`
    const storyFlowId = sql<
      string | null
    >`${igStoryAutomationModel.reply}->>'value'`

    const [comments, stories, keywordRules] = await Promise.all([
      tx
        .select({
          id: commentAutomationModel.id,
          flowId: commentFlowId,
          type: commentAutomationModel.type,
          isActive: commentAutomationModel.isActive,
          post: commentAutomationModel.post,
          includeKeywords: commentAutomationModel.includeKeywords,
        })
        .from(commentAutomationModel)
        .where(
          and(
            eq(commentAutomationModel.workspaceId, input.workspaceId),
            sql`${commentAutomationModel.privateReply}->>'type' = 'flow'`,
            inArray(commentFlowId, input.flowIds),
          ),
        ),
      tx
        .select({
          id: igStoryAutomationModel.id,
          flowId: storyFlowId,
          trigger: igStoryAutomationModel.trigger,
          isActive: igStoryAutomationModel.isActive,
          includeKeywords: igStoryAutomationModel.includeKeywords,
        })
        .from(igStoryAutomationModel)
        .where(
          and(
            eq(igStoryAutomationModel.workspaceId, input.workspaceId),
            sql`${igStoryAutomationModel.reply}->>'type' = 'flow'`,
            inArray(storyFlowId, input.flowIds),
          ),
        ),
      tx
        .select({
          id: automatedResponseModel.id,
          flowId: automatedResponseModel.flowId,
          type: automatedResponseModel.type,
          isActive: automatedResponseModel.status,
          keywords: automatedResponseModel.keywords,
        })
        .from(automatedResponseModel)
        .where(
          and(
            eq(automatedResponseModel.workspaceId, input.workspaceId),
            inArray(automatedResponseModel.flowId, input.flowIds),
          ),
        ),
    ])

    return { comments, stories, keywordRules }
  },
}
