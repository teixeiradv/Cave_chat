"use server"

import { withSignupLinkBypass } from "@chatbotx.io/auth/server"
import { resolveTenantByDomain, withTenant } from "@chatbotx.io/auth/tenant"
import { signupLinkService } from "@chatbotx.io/business"
import { ChatbotXException } from "@chatbotx.io/business/errors"
import { APIError } from "better-auth"
import { headers } from "next/headers"
import { z } from "zod"
import { auth } from "@/lib/auth/auth"
import { getDomainFromHeader } from "@/lib/domain"
import { logger } from "@/lib/log"
import { checkApiRateLimit } from "@/lib/rate-limit/api-rate-limit"
import {
  getGuestClientIp,
  UNKNOWN_CLIENT_IP,
} from "@/lib/rate-limit/guest-rate-limit"
import { actionClient } from "@/lib/safe-action"

const fail = (message: string, code = "signupLinkFailed") =>
  new ChatbotXException(message, code, 400)

/**
 * Public: creates an account from a DarkChat magic sign-up link. The account
 * is created through better-auth (same hooks, password rules and provisioning
 * as a normal sign-up), born with the email already verified, and the visitor
 * is signed in right away — no email/SMTP involved.
 */
export const signUpWithLinkAction = actionClient
  .inputSchema(
    z.object({
      code: z.string().min(8).max(128),
      name: z.string().trim().min(1).max(120),
      email: z.string().trim().toLowerCase().email(),
      password: z.string().min(8).max(100),
    }),
  )
  .action(async ({ parsedInput }) => {
    const { code, name, email, password } = parsedInput
    const requestHeaders = await headers()

    const clientIp = getGuestClientIp(requestHeaders)
    const rateLimit = await checkApiRateLimit({
      scope: "signup-link-rate-limit",
      key: clientIp,
      limit: clientIp === UNKNOWN_CLIENT_IP ? 100 : 10,
    })
    if (rateLimit.limited) {
      throw fail(
        `Muitas tentativas. Tente de novo em ${rateLimit.retryAfter}s.`,
        "tooManyRequests",
      )
    }

    const tenantId = await resolveTenantByDomain(await getDomainFromHeader())

    return await withTenant(tenantId, async () => {
      if (await signupLinkService.emailTaken(email, tenantId)) {
        throw fail("Este e-mail já tem uma conta. Faça login.", "emailTaken")
      }

      const link = await signupLinkService.reserve(code, tenantId)
      if (!link) {
        throw fail("Este link de cadastro é inválido, expirou ou já foi usado.")
      }

      try {
        await withSignupLinkBypass(code, () =>
          auth.api.signUpEmail({
            body: { name, email, password },
            headers: requestHeaders,
          }),
        )
      } catch (error) {
        await signupLinkService.release(link.id)
        if (error instanceof APIError) {
          throw fail(error.body?.message ?? "Não foi possível criar a conta.")
        }
        throw error
      }

      await signupLinkService.markEmailVerified(email, tenantId)

      try {
        await auth.api.signInEmail({
          body: { email, password },
          headers: requestHeaders,
        })
        return { signedIn: true }
      } catch (error) {
        // The account exists and is verified; the visitor can sign in by hand.
        logger.warn({ err: error }, "Signup link: auto sign-in failed")
        return { signedIn: false }
      }
    })
  })
