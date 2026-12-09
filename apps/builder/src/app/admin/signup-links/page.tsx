import { signupLinkService, userService } from "@chatbotx.io/business"
import { ROOT_TENANT_ID } from "@chatbotx.io/database/schema"
import { notFound } from "next/navigation"
import { SignupLinksManager } from "@/features/signup-links/components/signup-links-manager"
import { getCurrentUser } from "@/lib/auth/utils"

export const dynamic = "force-dynamic"

/** Super-admin (gated by the `/admin` layout): magic sign-up links. */
export default async function AdminSignupLinksPage() {
  const user = await getCurrentUser()
  if (!user) {
    return notFound()
  }
  const dbUser = await userService.findById(user.id)
  const links = await signupLinkService.list(dbUser?.tenantId ?? ROOT_TENANT_ID)

  return (
    <div className="space-y-4">
      <div>
        <h3 className="font-bold text-lg sm:text-xl">Links de cadastro</h3>
        <p className="text-muted-foreground text-sm">
          Gere um link mágico e envie para a pessoa: ela cria a conta já
          confirmada e entra direto, sem e-mail de verificação.
        </p>
      </div>
      <SignupLinksManager links={links} />
    </div>
  )
}
