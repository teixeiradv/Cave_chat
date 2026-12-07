"use client"

import type { WorkspaceResource } from "@/features/workspaces/schema/resource"
import { WorkspaceDeletionCard } from "./components/workspace-deletion-card"
import { UpdateWorkspaceAdvancedForm } from "./update-workspace-advanced-form"
import { UpdateWorkspaceBasicForm } from "./update-workspace-basic-form"

// CaveChat: sem o cartão "Acesso de suporte da plataforma" — ele serve para o
// suporte do ChatbotX (SaaS) abrir o espaço de trabalho do cliente, o que não
// existe no CaveChat.
export function UpdateWorkspaceForm({
  workspace,
}: {
  workspace: WorkspaceResource
}) {
  return (
    <div className="flex flex-col gap-4">
      <UpdateWorkspaceBasicForm workspace={workspace} />
      <UpdateWorkspaceAdvancedForm workspace={workspace} />
      <WorkspaceDeletionCard
        workspace={{
          id: workspace.id,
          purgeStartedAt: workspace.purgeStartedAt,
          scheduledDeletionAt: workspace.scheduledDeletionAt,
        }}
      />
    </div>
  )
}
