import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

// DarkChat: rota no formato da Gaio (/settings/me) — é o perfil da pessoa,
// que no DarkChat fica em /account.
export default function GaioRedirectPage() {
  redirect("/account")
}
