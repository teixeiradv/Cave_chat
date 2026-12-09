import { isWorkspaceScheduledForDeletion } from "@chatbotx.io/business"
import type { ReactNode } from "react"
import { hasWorkspacePermission } from "@/lib/auth/permission-routes"
import { getCurrentUserAndTargetWorkspace } from "@/lib/auth/utils"
import { SettingsTab } from "./tab"

/**
 * DarkChat: moldura das Configurações (menu à esquerda + conteúdo). Usada no
 * layout de /settings e também em Etiquetas, Campos personalizados e Webhooks,
 * que moram fora de /settings mas aparecem no mesmo menu — assim o menu da
 * esquerda não some ao clicar nelas.
 *
 * O menu só aparece para superAdmin (quem pode abrir /settings); os outros
 * membros veem só a página.
 */
export async function SettingsShell({
  workspaceId,
  children,
}: {
  workspaceId: string
  children: ReactNode
}) {
  const result = await getCurrentUserAndTargetWorkspace(workspaceId)
  const canSeeSettings = result
    ? hasWorkspacePermission(
        result.targetWorkspaceMember.permissions,
        "superAdmin",
      )
    : false
  if (!canSeeSettings) {
    return <>{children}</>
  }
  const scheduledForDeletion = result?.targetWorkspace
    ? isWorkspaceScheduledForDeletion(result.targetWorkspace)
    : false

  return (
    <div className="flex flex-col gap-6 md:flex-row">
      <SettingsTab scheduledForDeletion={scheduledForDeletion} />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  )
}
