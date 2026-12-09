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

/**
 * DarkChat: 00:00 of the 1st of the current month in Brasília time (UTC-3, no
 * DST since 2019), as a UTC instant.
 */
export function startOfMonthInBrazil(now: Date): Date {
  const brasilia = new Date(now.getTime() - 3 * 60 * 60 * 1000)
  return new Date(
    Date.UTC(brasilia.getUTCFullYear(), brasilia.getUTCMonth(), 1, 3),
  )
}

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
   * DarkChat: this month's activations (comments that triggered a comment
   * automation starting the flow — repeats count) and distinct contacts
   * behind them, per flow. Flows with none get no entry.
   */
  async listRunStatsByFlowIds(input: {
    workspaceId: string
    flowIds: string[]
    now?: Date
  }): Promise<FlowRunStatsByFlowId> {
    const rows = await flowRunStatsRepository.countByFlowIds({
      workspaceId: input.workspaceId,
      flowIds: input.flowIds,
      since: startOfMonthInBrazil(input.now ?? new Date()),
    })
    const result: FlowRunStatsByFlowId = {}
    for (const row of rows) {
      result[String(row.flowId)] = {
        activations: Number(row.activations),
        contacts: Number(row.contacts),
      }
    }
    return result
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
