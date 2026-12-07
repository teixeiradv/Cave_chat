import type { MenuItem, TranslationFn } from "../types"
import { performActionMenus } from "./menu"

/**
 * CaveChat: groups of "Outras ações" that only make sense with features the
 * CaveChat does not use — Campanhas (broadcasts), Sequências and e-mail (SMTP
 * channel, e-mail topics and the e-mail marketing integrations). They leave
 * the picker only: a flow that already has one of these steps keeps opening,
 * editing and running it.
 *
 * Kept apart from `performActionMenus` so that menu (and its tests) stays the
 * same as upstream ChatbotX.
 */
const CAVECHAT_HIDDEN_ACTION_GROUPS = [
  "flows.actions.broadcastActions",
  "flows.actions.sequenceActions",
  "flows.actions.emailActions",
] as const

export const cavechatPerformActionMenus = (t: TranslationFn): MenuItem[] => {
  const hiddenLabels = new Set<string>(
    CAVECHAT_HIDDEN_ACTION_GROUPS.map((key) => t(key)),
  )
  return performActionMenus(t).filter((item) => !hiddenLabels.has(item.label))
}
