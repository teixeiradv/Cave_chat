import {
  flowRepository,
  flowRunStatsRepository,
  flowTriggerLinkRepository,
} from "@chatbotx.io/database/repositories"

export type FlowTriggerKind =
  | "comment"
  | "liveComment"
  | "storyReply"
  | "storyMention"
  | "keyword"
  | "outboundKeyword"

/** One automation that starts a flow, as shown in the flows list. */
export type FlowTriggerSummary = {
  id: string
  kind: FlowTriggerKind
  /** Comment automation channel (`instagram`, `messenger`, …); null otherwise. */
  channel: string | null
  isActive: boolean
  /** Fires on any comment / message (no keyword list). */
  anyKeyword: boolean
  keywords: string[]
}

export type FlowTriggersByFlowId = Record<string, FlowTriggerSummary[]>

/** DarkChat: how many times each flow started and how many contacts ran it. */
export type FlowRunStats = { activations: number; contacts: number }
export type FlowRunStatsByFlowId = Record<string, FlowRunStats>

const keywordsOf = (raw: unknown): { any: boolean; keywords: string[] } => {
  const value = raw as { type?: string; value?: string[] } | null
  const keywords = (value?.value ?? []).filter(Boolean)
  // `all` (and `mentions`) match any comment: no keyword list to show.
  const any = !value?.type || value.type === "all" || keywords.length === 0
  return { any, keywords: any ? [] : keywords }
}

export const flowListSummaryService = {
  /**
   * What starts each of `flowIds` (comment automations, story automations,
   * keyword rules pointing at the flow), grouped by flow id. Flows with no
   * such automation get no entry.
   */
  async listTriggersByFlowIds(input: {
    workspaceId: string
    flowIds: string[]
  }): Promise<FlowTriggersByFlowId> {
    const { comments, stories, keywordRules } =
      await flowTriggerLinkRepository.listByFlowIds(input)

    const result: FlowTriggersByFlowId = {}
    const push = (flowId: string | null, trigger: FlowTriggerSummary) => {
      if (!flowId) {
        return
      }
      const key = String(flowId)
      result[key] ??= []
      result[key].push(trigger)
    }

    for (const row of comments) {
      const { any, keywords } = keywordsOf(row.includeKeywords)
      const isLive = (row.post as { type?: string } | null)?.type === "live"
      push(row.flowId, {
        id: String(row.id),
        kind: isLive ? "liveComment" : "comment",
        channel: row.type,
        isActive: row.isActive,
        anyKeyword: any,
        keywords,
      })
    }
    for (const row of stories) {
      const { any, keywords } = keywordsOf(row.includeKeywords)
      push(row.flowId, {
        id: String(row.id),
        kind: row.trigger === "storyMention" ? "storyMention" : "storyReply",
        channel: "instagram",
        isActive: row.isActive,
        anyKeyword: any,
        keywords,
      })
    }
    for (const row of keywordRules) {
      const keywords = (row.keywords ?? []).filter(Boolean)
      push(row.flowId, {
        id: String(row.id),
        kind: row.type === "outbound" ? "outboundKeyword" : "keyword",
        channel: null,
        isActive: row.isActive,
        anyKeyword: keywords.length === 0,
        keywords,
      })
    }
    return result
  },

  /**
   * DarkChat: activations (every start of the flow, counted since this was
   * deployed) and distinct contacts (since contact activity tracking began)
   * per flow. Flows never run get no entry.
   */
  async listRunStatsByFlowIds(input: {
    workspaceId: string
    flowIds: string[]
  }): Promise<FlowRunStatsByFlowId> {
    const [activations, contacts] = await Promise.all([
      flowRunStatsRepository.countActivationsByFlowIds(input),
      flowRunStatsRepository.countContactsByFlowIds(input),
    ])
    const result: FlowRunStatsByFlowId = {}
    for (const row of activations) {
      const key = String(row.flowId)
      result[key] ??= { activations: 0, contacts: 0 }
      result[key].activations = Number(row.total)
    }
    for (const row of contacts) {
      const key = String(row.flowId)
      result[key] ??= { activations: 0, contacts: 0 }
      result[key].contacts = Number(row.total)
    }
    return result
  },

  /** DarkChat: records one start of a flow (one activation). */
  async recordRun(input: {
    workspaceId: string
    flowId: string
    flowVersionId: string
    conversationId: string | null
  }): Promise<void> {
    await flowRunStatsRepository.recordRun(input)
  },

  /** Total and active flows in a folder (and name search). */
  async countByStatus(input: {
    workspaceId: string
    folderId?: string | null
    name?: string | null
  }): Promise<{ total: number; active: number }> {
    const base = {
      workspaceId: input.workspaceId,
      folderId: input.folderId,
      name: input.name,
    }
    const [total, active] = await Promise.all([
      flowRepository.count(base),
      flowRepository.count({ ...base, active: true }),
    ])
    return { total, active }
  },
}
