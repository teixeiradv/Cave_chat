"use client"

import { isWorkspaceScheduledForDeletion } from "@chatbotx.io/business/workspace-lifecycle/predicates"
import { Switch } from "@chatbotx.io/ui/components/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@chatbotx.io/ui/components/ui/tooltip"
import { cn } from "@chatbotx.io/ui/lib/utils"
import { useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { updateWorkspaceStatusAction } from "../actions/update-workspace-status-action"
import { WorkspaceScheduleDialog } from "./workspace-schedule-dialog"

type Schedule = { startTime: string | null; endTime: string | null }

export function WorkspaceStatusSwitch({
  canManageStatus,
  workspace,
}: {
  canManageStatus: boolean
  workspace: {
    id: string
    isActive: boolean
    startTime: string | null
    endTime: string | null
    scheduledDeletionAt?: Date | string | null
  }
}) {
  const t = useTranslations()
  const router = useRouter()
  const scheduledForDeletion = isWorkspaceScheduledForDeletion(workspace)
  const [isActive, setIsActive] = useState(workspace.isActive)
  const [schedule, setSchedule] = useState<Schedule>({
    startTime: workspace.startTime,
    endTime: workspace.endTime,
  })
  const [showScheduleDialog, setShowScheduleDialog] = useState(false)

  useEffect(() => {
    setIsActive(workspace.isActive)
  }, [workspace.isActive])

  useEffect(() => {
    setSchedule({ startTime: workspace.startTime, endTime: workspace.endTime })
  }, [workspace.startTime, workspace.endTime])

  const handleCheckedChange = async (checked: boolean) => {
    if (checked) {
      setShowScheduleDialog(true)
      return
    }

    try {
      const result = await updateWorkspaceStatusAction(workspace.id, {
        isActive: false,
        startTime: schedule.startTime,
        endTime: schedule.endTime,
      })
      if (result?.serverError || result?.validationErrors) {
        toast.error(result.serverError ?? t("messages.unknownError"))
        return
      }
      setIsActive(false)
      toast.success(t("workspace.schedule.deactivated"))
      router.refresh()
    } catch {
      toast.error(t("messages.unknownError"))
    }
  }

  const canToggle = canManageStatus && !scheduledForDeletion
  const statusLabel = isActive ? "Automações ligadas" : "Automações pausadas"
  let helpText =
    "Desligue para pausar todas as respostas automáticas deste espaço (fluxos, comentários e IA). Ao ligar, você pode definir um horário de atividade."
  if (scheduledForDeletion) {
    helpText = t("workspace.deletion.navDisabledTooltip")
  } else if (!canManageStatus) {
    helpText = t("workspace.schedule.permissionRequired")
  }

  // DarkChat: the switch used to float unlabeled in the card corner. It now
  // sits in the card footer with a visible label and an explanatory tooltip.
  return (
    <>
      <Tooltip>
        <TooltipTrigger
          render={
            // biome-ignore lint/a11y/noLabelWithoutControl: the Switch below is the control
            <label
              className={cn(
                "inline-flex min-w-0 items-center gap-2 text-xs",
                canToggle ? "cursor-pointer" : "cursor-default",
                isActive ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <Switch
                aria-label={statusLabel}
                checked={isActive}
                disabled={!canToggle}
                onCheckedChange={canToggle ? handleCheckedChange : undefined}
                onClick={(e) => e.stopPropagation()}
                size="sm"
              />
              <span className="truncate">{statusLabel}</span>
            </label>
          }
        />
        <TooltipContent className="max-w-64">{helpText}</TooltipContent>
      </Tooltip>

      <WorkspaceScheduleDialog
        onOpenChange={setShowScheduleDialog}
        onSuccess={(savedSchedule) => {
          setIsActive(true)
          setSchedule(savedSchedule)
          router.refresh()
        }}
        open={showScheduleDialog}
        workspace={workspace}
      />
    </>
  )
}
