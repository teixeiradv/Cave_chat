"use client"

import { useRouter } from "next/navigation"
import type { InstagramLogins } from "../lib/login-options"
import { AddInstagramDialog } from "./add-instagram-dialog"

type InstagramLoginSelectProps = {
  logins: InstagramLogins
  workspaceId?: string | null
}

export function InstagramLoginSelect({
  logins,
  workspaceId,
}: InstagramLoginSelectProps) {
  const router = useRouter()

  return (
    <AddInstagramDialog
      logins={logins}
      onOpenChange={(open) => {
        if (!open) {
          router.back()
        }
      }}
      open={true}
      workspaceId={workspaceId}
    />
  )
}
