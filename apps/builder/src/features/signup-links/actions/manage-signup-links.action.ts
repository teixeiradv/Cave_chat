"use server"

import { signupLinkService } from "@chatbotx.io/business"
import { ROOT_TENANT_ID } from "@chatbotx.io/database/schema"
import { revalidatePath } from "next/cache"
import { z } from "zod"
import { superAdminActionClient } from "@/lib/safe-action"

/** Super-admin only: issues a magic sign-up link (`/auth/cadastro/<code>`). */
export const createSignupLinkAction = superAdminActionClient
  .inputSchema(
    z.object({
      label: z.string().trim().max(120).default(""),
      maxUses: z.coerce.number().int().min(1).max(1000),
      validDays: z.coerce.number().int().min(1).max(365),
    }),
  )
  .action(async ({ parsedInput, ctx }) => {
    const link = await signupLinkService.create({
      createdBy: ctx.user.id,
      tenantId: ctx.user.tenantId ?? ROOT_TENANT_ID,
      label: parsedInput.label,
      maxUses: parsedInput.maxUses,
      validDays: parsedInput.validDays,
    })
    revalidatePath("/admin/signup-links")
    return { code: link.code }
  })

export const revokeSignupLinkAction = superAdminActionClient
  .inputSchema(z.object({ id: z.string().min(1) }))
  .action(async ({ parsedInput }) => {
    await signupLinkService.revoke(parsedInput.id)
    revalidatePath("/admin/signup-links")
    return { ok: true }
  })
