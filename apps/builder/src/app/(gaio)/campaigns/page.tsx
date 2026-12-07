import { redirectToWorkspacePage } from "@/lib/gaio-redirect"

export const dynamic = "force-dynamic"

// CaveChat: Campanhas saiu de Leads; o link antigo (/campaigns) leva ao
// Live Chat, a primeira aba de Leads.
export default async function GaioRedirectPage() {
  await redirectToWorkspacePage("inbox")
  return null
}
