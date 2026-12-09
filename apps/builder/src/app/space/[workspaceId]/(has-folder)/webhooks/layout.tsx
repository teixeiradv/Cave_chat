import { folderTypes } from "@chatbotx.io/database/partials"
import type { ReactNode } from "react"
import { SettingsShell } from "@/app/space/[workspaceId]/(settings)/settings/settings-shell"
import { FolderStoreProvider } from "@/features/folders/provider/folder-store-context"
import { resolveGuardedWorkspaceId } from "@/lib/auth/require-workspace-permission"

export default async function WebhooksLayout({
  children,
  params,
}: {
  children: ReactNode
  params: Promise<{ workspaceId: string }>
}) {
  const workspaceId = await resolveGuardedWorkspaceId(params, "superAdmin")

  return (
    <FolderStoreProvider
      autoInitialize={true}
      folderType={folderTypes.enum.webhook}
      workspaceId={workspaceId}
    >
      {/* DarkChat: Webhooks aparece dentro do menu das Configurações. */}
      <SettingsShell workspaceId={workspaceId}>{children}</SettingsShell>
    </FolderStoreProvider>
  )
}
