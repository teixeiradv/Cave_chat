"use client"

import { createContext, useContext } from "react"

/**
 * What starts this automation, shown in the Gaio-style "Gatilho" block at the
 * start of the canvas. In CaveChat a trigger is not part of the flow: an
 * Instagram comment automation points its private reply at the flow, so the
 * flow page loads the ones that point here.
 */
export type FlowTrigger = {
  id: string
  name: string
  isActive: boolean
  postType: string
  postCount: number
  keywordType: string
  keywords: string[]
  publicReplies: number
  /** The public reply texts, for editing the trigger in the wizard. */
  publicReplyTexts: string[]
  /** `post.value` (post ids when `postType` is `postIds`). */
  postIds: string[]
  /** The automation's full `options`, kept as-is when the wizard saves. */
  options: Record<string, unknown>
  /** DarkChat contingency automation (`options.fallback`). */
  isContingency: boolean
}

type FlowTriggersValue = {
  workspaceId: string
  flowId: string
  flowName: string
  triggers: FlowTrigger[]
}

const FlowTriggersContext = createContext<FlowTriggersValue | null>(null)

export const FlowTriggersProvider = FlowTriggersContext.Provider

export const useFlowTriggers = () => useContext(FlowTriggersContext)
