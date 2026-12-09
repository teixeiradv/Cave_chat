import { getIdFromParams } from "@chatbotx.io/utils"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { SettingsShell } from "@/app/space/[workspaceId]/(settings)/settings/settings-shell"
import { FolderStoreProvider } from "@/features/folders/provider/folder-store-context"

// DarkChat: Etiquetas faz parte das Configurações — mostra o mesmo menu da
// esquerda (SettingsShell) em vez da fileira de abas antiga do ChatbotX.
export default async function TagsLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ workspaceId: string }>
}) {
  const workspaceId = getIdFromParams(await params, "workspaceId")
  if (!workspaceId) {
    return notFound()
  }

  return (
    <FolderStoreProvider folderType="tag" workspaceId={workspaceId}>
      <SettingsShell workspaceId={workspaceId}>{children}</SettingsShell>
    </FolderStoreProvider>
  )
}
