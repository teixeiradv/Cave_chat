"use client"

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@chatbotx.io/ui/components/ui/alert-dialog"
import { Loader2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import { useState } from "react"
import { toast } from "sonner"
import { deleteIgCommentAction } from "@/features/ig-comments/actions/delete-ig-comment.action"

/**
 * DarkChat: confirms and deletes one flow trigger (an Instagram comment
 * automation) from the flow editor — the same `deleteIgCommentAction` the
 * comment automations list uses.
 */
export function DeleteTriggerDialog({
  workspaceId,
  trigger,
  onOpenChange,
  onDeleted,
}: {
  workspaceId: string
  /** The trigger to delete; `null` keeps the dialog closed. */
  trigger: { id: string; name: string } | null
  onOpenChange: (open: boolean) => void
  onDeleted?: () => void
}) {
  const router = useRouter()
  const [isPending, setIsPending] = useState(false)

  const handleDelete = async () => {
    if (!trigger) {
      return
    }
    setIsPending(true)
    try {
      const result = await deleteIgCommentAction.bind(
        null,
        workspaceId,
        trigger.id,
      )()
      if (result?.serverError) {
        toast.error(result.serverError)
        return
      }
      toast.success("Gatilho excluído")
      onOpenChange(false)
      onDeleted?.()
      router.refresh()
    } finally {
      setIsPending(false)
    }
  }

  return (
    <AlertDialog onOpenChange={onOpenChange} open={trigger !== null}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Excluir gatilho?</AlertDialogTitle>
          <AlertDialogDescription>
            {trigger?.name ? `"${trigger.name}" ` : "Este gatilho "}
            deixa de iniciar esta automação e é apagado. Não dá para desfazer.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={isPending}>Cancelar</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-white hover:bg-destructive/90"
            disabled={isPending}
            onClick={(event) => {
              event.preventDefault()
              handleDelete()
            }}
          >
            {isPending ? (
              <Loader2Icon className="me-2 size-4 animate-spin" />
            ) : null}
            Excluir
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  )
}
