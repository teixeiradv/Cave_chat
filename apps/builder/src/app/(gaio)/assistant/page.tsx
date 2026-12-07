import { redirectToWorkspacePage } from "@/lib/gaio-redirect"

export const dynamic = "force-dynamic"

// CaveChat: o Assistente saiu do menu; o link antigo (/assistant) leva ao
// painel Geral.
export default async function GaioRedirectPage() {
  await redirectToWorkspacePage("dashboard")
  return null
}
