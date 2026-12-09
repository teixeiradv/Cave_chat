import type { ReactNode } from "react"
import { resolveGuardedWorkspaceId } from "@/lib/auth/require-workspace-permission"
import { SettingsShell } from "./settings-shell"

type LayoutSettingProps = {
  children: ReactNode
  params: Promise<{ workspaceId: string }>
}

export default async function SettingLayout({
  children,
  params,
}: LayoutSettingProps) {
  const workspaceId = await resolveGuardedWorkspaceId(params, "superAdmin")

  return <SettingsShell workspaceId={workspaceId}>{children}</SettingsShell>
}
