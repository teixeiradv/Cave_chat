import { sql } from "drizzle-orm"

/**
 * Relational-query form of the canonical raw-SQL unread predicate in
 * `packages/database/src/queries/contact-filter/index.ts` (the `unread` case).
 * Keep both representations in sync when the unread definition changes.
 *
 * A conversation is unread only when the CONTACT wrote something the agent has
 * not read yet: `contactRepliedAt IS NOT NULL AND (agentLastReadAt IS NULL OR
 * contactRepliedAt > agentLastReadAt)`. Our own outgoing messages (agent, bot,
 * broadcast, native-app echo) move `lastActivityAt` but not `contactRepliedAt`,
 * so a conversation where only our message is newer never shows as unread.
 * "Mark as unread" stays compatible: it moves `agentLastReadAt` back to the
 * second-newest incoming message (or NULL), which is older than the newest one.
 */
export const conversationUnreadWhere = {
  OR: [
    {
      agentLastReadAt: { isNull: true },
      contactRepliedAt: { isNotNull: true },
    },
    { contactRepliedAt: { gt: sql`"agentLastReadAt"` } },
  ],
} satisfies Record<string, unknown>
