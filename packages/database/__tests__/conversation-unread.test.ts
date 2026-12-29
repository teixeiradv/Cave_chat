import { PgDialect } from "drizzle-orm/pg-core"
import { describe, expect, test } from "vitest"
import { conversationUnreadWhere } from "../src/queries/conversation-unread"

describe("conversationUnreadWhere", () => {
  test("counts only contact messages newer than the agent's last read", () => {
    expect(conversationUnreadWhere.OR[0]).toEqual({
      agentLastReadAt: { isNull: true },
      contactRepliedAt: { isNotNull: true },
    })
    expect(conversationUnreadWhere.OR[1].contactRepliedAt).toHaveProperty("gt")

    const query = new PgDialect().sqlToQuery(
      conversationUnreadWhere.OR[1].contactRepliedAt.gt,
    )
    expect(query.sql).toBe('"agentLastReadAt"')
    expect(query.params).toEqual([])
  })

  test("ignores lastActivityAt, so our own outgoing messages never count", () => {
    expect(conversationUnreadWhere.OR[0]).not.toHaveProperty("lastActivityAt")
    expect(conversationUnreadWhere.OR[1]).not.toHaveProperty("lastActivityAt")
  })
})
