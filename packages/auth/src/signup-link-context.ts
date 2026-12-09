import { AsyncLocalStorage } from "node:async_hooks"

/**
 * DarkChat magic sign-up links.
 *
 * A super admin issues a one-off link (`/auth/cadastro/<code>`); whoever opens
 * it creates an account that is already verified, without depending on SMTP.
 * The builder's server action validates the code, then runs better-auth's
 * `signUpEmail` inside `withSignupLinkBypass` so that:
 *   - the sign-up lockdown (`AUTH_DISABLE_SIGNUP`) does not reject it, and
 *   - no verification email is attempted (the action marks the email verified).
 *
 * Only server code can enter this context — there is no request input that
 * toggles it. Pinned to `globalThis` for the same duplicate-bundle reason as
 * the tenant store in `tenant-context.ts`.
 */
type SignupLinkStore = { code: string }

const globalForSignupLink = globalThis as typeof globalThis & {
  __darkchatSignupLinkStorage?: AsyncLocalStorage<SignupLinkStore>
}

if (!globalForSignupLink.__darkchatSignupLinkStorage) {
  globalForSignupLink.__darkchatSignupLinkStorage =
    new AsyncLocalStorage<SignupLinkStore>()
}

const signupLinkStorage = globalForSignupLink.__darkchatSignupLinkStorage

/** Run `fn` as a sign-up that was already authorized by a magic link. */
export function withSignupLinkBypass<T>(code: string, fn: () => T): T {
  return signupLinkStorage.run({ code }, fn)
}

/** `true` while running inside `withSignupLinkBypass`. */
export function isSignupLinkBypassActive(): boolean {
  return Boolean(signupLinkStorage.getStore()?.code)
}
