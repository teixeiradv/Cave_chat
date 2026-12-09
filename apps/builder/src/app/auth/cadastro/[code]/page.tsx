import { resolveTenantByDomain } from "@chatbotx.io/auth/tenant"
import { signupLinkService } from "@chatbotx.io/business"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@chatbotx.io/ui/components/ui/card"
import Link from "next/link"
import { MagicSignUpForm } from "@/features/signup-links/components/magic-sign-up-form"
import { getDomainFromHeader } from "@/lib/domain"

export const dynamic = "force-dynamic"

/** Public: DarkChat magic sign-up link (`/auth/cadastro/<code>`). */
export default async function MagicSignUpPage(props: {
  params: Promise<{ code: string }>
}) {
  const { code } = await props.params
  const tenantId = await resolveTenantByDomain(await getDomainFromHeader())
  const link = await signupLinkService.findUsable(code, tenantId)

  if (!link) {
    return (
      <Card>
        <CardHeader className="text-center">
          <CardTitle>Link de cadastro indisponível</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 text-center text-muted-foreground text-sm">
          <p>
            Este link é inválido, expirou ou já foi usado. Peça um novo link a
            quem te enviou.
          </p>
          <Link className="text-foreground underline" href="/auth/sign-in">
            Já tenho conta — entrar
          </Link>
        </CardContent>
      </Card>
    )
  }

  return <MagicSignUpForm code={code} />
}
