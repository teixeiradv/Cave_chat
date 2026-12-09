import type { ChannelType } from "@chatbotx.io/database/partials"

/**
 * CaveChat: channels the product does not offer. They leave every *entry
 * point* — the settings channels list, the create-channel picker and the
 * platform admin's channel list — through the same two gates as the other
 * channel-visibility rules (`filterPreviewChannels` for the creatable lists,
 * `resolveChannelPolicy` for the settings rows).
 *
 * Like `Tenant.hiddenChannels` (AGENTS.md invariant 18) this is a UI gate, not
 * authorization: webhooks, sending and existing inboxes are untouched, and a
 * workspace that already has one of these channels connected keeps its
 * settings row, so it can still be managed and disconnected.
 */
export const CAVECHAT_HIDDEN_CHANNELS: readonly ChannelType[] = [
  "threads",
  "telegram",
  "zalo",
  "smtp",
  "api",
]

export const isCaveChatHiddenChannel = (channel: ChannelType): boolean =>
  CAVECHAT_HIDDEN_CHANNELS.includes(channel)
