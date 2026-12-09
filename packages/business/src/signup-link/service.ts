import { and, db, desc, eq, gt, isNull } from "@chatbotx.io/database/client"
import { invitationModel, userModel } from "@chatbotx.io/database/schema"
import type { InvitationModel } from "@chatbotx.io/database/types"
import { createId } from "@chatbotx.io/utils"
import { addDays } from "date-fns"

/**
 * DarkChat magic sign-up links ("link mágico de criação de conta").
 *
 * Stored in the existing `Invitation` table as rows WITHOUT a `workspaceId`:
 * the workspace-invite code (`invitationService`) already treats such rows as
 * invalid, so they can never be accepted as a workspace invite. The link's own
 * settings live under `permissions.darkchatSignupLink`. No migration needed.
 */
export type SignupLinkMeta = {
  label: string
  maxUses: number
  uses: number
  tenantId: string
}

type SignupLinkPermissions = { darkchatSignupLink: SignupLinkMeta }

export type SignupLink = {
  id: string
  code: string
  createdAt: Date
  expiresAt: Date
  label: string
  maxUses: number
  uses: number
}

/** 16 random bytes (128 bits), base64url — same strength as invite codes. */
const generateCode = (): string =>
  btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(16))))
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replaceAll("=", "")

const readMeta = (row: InvitationModel): SignupLinkMeta | null => {
  if (row.workspaceId) {
    return null
  }
  const meta = (row.permissions as unknown as Partial<SignupLinkPermissions>)
    ?.darkchatSignupLink
  if (!meta || typeof meta.maxUses !== "number") {
    return null
  }
  return meta
}

const toSignupLink = (
  row: InvitationModel,
  meta: SignupLinkMeta,
): SignupLink => ({
  id: row.id,
  code: row.code,
  createdAt: row.createdAt,
  expiresAt: row.expiresAt,
  label: meta.label,
  maxUses: meta.maxUses,
  uses: meta.uses,
})

const toPermissions = (meta: SignupLinkMeta) =>
  ({ darkchatSignupLink: meta }) as unknown as InvitationModel["permissions"]

class SignupLinkService {
  async create(props: {
    createdBy: string
    tenantId: string
    label: string
    maxUses: number
    validDays: number
  }): Promise<SignupLink> {
    const meta: SignupLinkMeta = {
      label: props.label,
      maxUses: props.maxUses,
      uses: 0,
      tenantId: props.tenantId,
    }
    const [row] = await db
      .insert(invitationModel)
      .values({
        id: createId(),
        code: generateCode(),
        permissions: toPermissions(meta),
        expiresAt: addDays(new Date(), props.validDays),
        workspaceId: null,
        invitedBy: props.createdBy,
      })
      .returning()
    if (!row) {
      throw new Error("Failed to create sign-up link")
    }
    return toSignupLink(row, meta)
  }

  /** Every sign-up link of the tenant, newest first (expired/used included). */
  async list(tenantId: string): Promise<SignupLink[]> {
    const rows = await db
      .select()
      .from(invitationModel)
      .where(isNull(invitationModel.workspaceId))
      .orderBy(desc(invitationModel.createdAt))
      .limit(200)
    return rows.flatMap((row) => {
      const meta = readMeta(row)
      return meta && meta.tenantId === tenantId ? [toSignupLink(row, meta)] : []
    })
  }

  async revoke(id: string): Promise<void> {
    await db
      .delete(invitationModel)
      .where(
        and(eq(invitationModel.id, id), isNull(invitationModel.workspaceId)),
      )
  }

  /** The link behind a code when it can still be used on this tenant. */
  async findUsable(code: string, tenantId: string): Promise<SignupLink | null> {
    const [row] = await db
      .select()
      .from(invitationModel)
      .where(
        and(
          eq(invitationModel.code, code),
          isNull(invitationModel.workspaceId),
          gt(invitationModel.expiresAt, new Date()),
        ),
      )
      .limit(1)
    const meta = row ? readMeta(row) : null
    if (!(row && meta) || meta.tenantId !== tenantId) {
      return null
    }
    return meta.uses < meta.maxUses ? toSignupLink(row, meta) : null
  }

  /**
   * Atomically takes one use of the link (row lock), or returns `null` when it
   * is unknown, expired, used up or from another tenant. Pair with `release`
   * when the sign-up then fails, so the use is given back.
   */
  async reserve(code: string, tenantId: string): Promise<SignupLink | null> {
    return await db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(invitationModel)
        .where(
          and(
            eq(invitationModel.code, code),
            isNull(invitationModel.workspaceId),
            gt(invitationModel.expiresAt, new Date()),
          ),
        )
        .limit(1)
        .for("update")
      const meta = row ? readMeta(row) : null
      if (!(row && meta) || meta.tenantId !== tenantId) {
        return null
      }
      if (meta.uses >= meta.maxUses) {
        return null
      }
      const next = { ...meta, uses: meta.uses + 1 }
      await tx
        .update(invitationModel)
        .set({ permissions: toPermissions(next) })
        .where(eq(invitationModel.id, row.id))
      return toSignupLink(row, next)
    })
  }

  async release(id: string): Promise<void> {
    await db.transaction(async (tx) => {
      const [row] = await tx
        .select()
        .from(invitationModel)
        .where(eq(invitationModel.id, id))
        .limit(1)
        .for("update")
      const meta = row ? readMeta(row) : null
      if (!(row && meta)) {
        return
      }
      await tx
        .update(invitationModel)
        .set({
          permissions: toPermissions({
            ...meta,
            uses: Math.max(0, meta.uses - 1),
          }),
        })
        .where(eq(invitationModel.id, id))
    })
  }

  /** `true` when an account with this email already exists on the tenant. */
  async emailTaken(email: string, tenantId: string): Promise<boolean> {
    const [row] = await db
      .select({ id: userModel.id })
      .from(userModel)
      .where(
        and(
          eq(userModel.email, email.trim().toLowerCase()),
          eq(userModel.tenantId, tenantId),
        ),
      )
      .limit(1)
    return Boolean(row)
  }

  /** Marks the freshly created account as verified (no email round-trip). */
  async markEmailVerified(email: string, tenantId: string): Promise<void> {
    await db
      .update(userModel)
      .set({ emailVerified: true })
      .where(
        and(
          eq(userModel.email, email.trim().toLowerCase()),
          eq(userModel.tenantId, tenantId),
        ),
      )
  }
}

export const signupLinkService = new SignupLinkService()
