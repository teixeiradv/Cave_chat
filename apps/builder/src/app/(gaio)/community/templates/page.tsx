import { redirectToWorkspacePage } from "@/lib/gaio-redirect"

export const dynamic = "force-dynamic"

// DarkChat: rota no formato da Gaio (/community/templates) leva aos
// Templates do espaço de trabalho.
export default async function GaioRedirectPage() {
  await redirectToWorkspacePage("templates")
  return null
}
