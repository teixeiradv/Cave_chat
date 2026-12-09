"use client"
import { notFound } from "next/navigation"
import type { ReactNode } from "react"
import { FolderStoreProvider } from "@/features/folders/provider/folder-store-context"
import { useWorkspaceId } from "@/hooks/routing"

// DarkChat: the section header already carries the "Fluxos | Respostas
// automáticas" tabs; the second tab row (Tags, Campos, Logs) that used to sit
// here duplicated it. Tags and custom fields live in Settings; error logs are
// linked from the flows toolbar's overflow menu.
export default function FolderableLayout({
  children,
}: {
  children: ReactNode
}) {
  const workspaceId = useWorkspaceId()
  if (!workspaceId) {
    return notFound()
  }

  return (
    <FolderStoreProvider folderType="flow" workspaceId={workspaceId}>
      {children}
    </FolderStoreProvider>
  )
}
