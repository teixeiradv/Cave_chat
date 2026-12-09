"use client"

import { DataTableColumnHeader } from "@chatbotx.io/ui/components/data-table/data-table-column-header"
import { Badge } from "@chatbotx.io/ui/components/ui/badge"
import { Button } from "@chatbotx.io/ui/components/ui/button"
import { Checkbox } from "@chatbotx.io/ui/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuCheckboxItem,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@chatbotx.io/ui/components/ui/dropdown-menu"
import { Switch } from "@chatbotx.io/ui/components/ui/switch"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@chatbotx.io/ui/components/ui/tooltip"
import { formatDate } from "@chatbotx.io/ui/lib/format"
import { cn } from "@chatbotx.io/ui/lib/utils"
import type { DataTableRowAction } from "@chatbotx.io/ui/types/data-table"
import type { ColumnDef, Row } from "@tanstack/react-table"
import {
  AtSignIcon,
  CopyPlus,
  DownloadIcon,
  EllipsisVerticalIcon,
  FolderUpIcon,
  type LucideIcon,
  MegaphoneIcon,
  MessageSquareTextIcon,
  RadioIcon,
  ReplyIcon,
  SendIcon,
  TextIcon,
  Trash,
  ZapOffIcon,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import type { useTranslations } from "next-intl"
import { useAction } from "next-safe-action/hooks"
import { type Dispatch, type SetStateAction, useEffect, useState } from "react"
import { toast } from "sonner"
import { LockBadge } from "@/features/templates/components/lock-badge"
import {
  useIsLocked,
  useIsUndeletable,
} from "@/features/templates/components/lock-context"
import { updateFlowAction } from "./actions/update-flow-action"
import { downloadFlowExport } from "./lib/download-flow-export"
import type {
  FlowRunStats,
  FlowRunStatsByFlowId,
  FlowTriggerSummary,
  FlowTriggersByFlowId,
} from "./queries/flow-list-types"
import type { FlowResource } from "./schema/resource"

type GetColumnsProps = {
  t: ReturnType<typeof useTranslations>
  setRowAction: Dispatch<
    SetStateAction<DataTableRowAction<FlowResource> | null>
  >
  invalidateFlows: () => void
  locale: string
  /** `null` when the trigger lookup failed: show no chip rather than a wrong one. */
  triggersByFlowId: FlowTriggersByFlowId | null
  /** `null` when the stats lookup failed: show "—" rather than a false zero. */
  runStatsByFlowId: FlowRunStatsByFlowId | null
}

export function getFlowColumns({
  t,
  setRowAction,
  locale,
  invalidateFlows,
  triggersByFlowId,
  runStatsByFlowId,
}: GetColumnsProps): ColumnDef<FlowResource>[] {
  return [
    {
      id: "select",
      header: ({ table }) => (
        <Checkbox
          aria-label={t("actions.selectAll")}
          checked={table.getIsAllPageRowsSelected()}
          className="translate-y-0.5"
          indeterminate={table.getIsSomePageRowsSelected()}
          onCheckedChange={(value) =>
            table.toggleAllPageRowsSelected(Boolean(value))
          }
        />
      ),
      cell: ({ row }) => (
        <Checkbox
          aria-label={t("actions.selectRow")}
          checked={row.getIsSelected()}
          className="translate-y-0.5"
          onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
        />
      ),
      size: 50,
      enableSorting: false,
      enableHiding: false,
    },
    {
      id: "name",
      accessorKey: "name",
      header: ({ column }) => (
        <DataTableColumnHeader column={column} title={t("fields.name.label")} />
      ),
      cell: ({ row }) => (
        <div className="flex min-w-0 max-w-90 flex-col gap-1.5 py-0.5">
          <div className="flex min-w-0 items-center">
            <Tooltip>
              <TooltipTrigger
                render={
                  <Link
                    className="min-w-0 truncate font-medium hover:underline"
                    href={`/space/${row.original.workspaceId}/flows/${row.original.id}`}
                  >
                    {row.original.name}
                  </Link>
                }
              />
              <TooltipContent>
                <p>{row.original.name}</p>
              </TooltipContent>
            </Tooltip>
            <LockBadge resourceId={row.original.id} />
          </div>
          <FlowTriggerChips
            triggers={
              triggersByFlowId
                ? (triggersByFlowId[row.original.id] ?? [])
                : null
            }
          />
        </div>
      ),
      meta: {
        label: t("fields.name.label"),
        placeholder: "Buscar automação…",
        variant: "text",
      },
      enableColumnFilter: true,
      size: 360,
      enableSorting: true,
      enableHiding: false,
    },
    {
      accessorKey: "status",
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t("fields.status.label")}
        />
      ),
      cell: ({ row }) => (
        <FlowStatusCell flow={row.original} invalidateFlows={invalidateFlows} />
      ),
      meta: {
        label: t("fields.status.label"),
      },
      size: 140,
      enableSorting: false,
      enableHiding: false,
    },
    {
      id: "activations",
      header: () => (
        <FlowStatHeader
          hint={t("flowRunStats.activationsHint")}
          title={t("flowRunStats.activations")}
        />
      ),
      cell: ({ row }) => (
        <FlowStatValue
          field="activations"
          flowId={row.original.id}
          locale={locale}
          stats={runStatsByFlowId}
        />
      ),
      meta: { label: t("flowRunStats.activations") },
      size: 110,
      enableSorting: false,
      enableHiding: false,
    },
    {
      id: "contacts",
      header: () => (
        <FlowStatHeader
          hint={t("flowRunStats.contactsHint")}
          title={t("flowRunStats.contacts")}
        />
      ),
      cell: ({ row }) => (
        <FlowStatValue
          field="contacts"
          flowId={row.original.id}
          locale={locale}
          stats={runStatsByFlowId}
        />
      ),
      meta: { label: t("flowRunStats.contacts") },
      size: 110,
      enableSorting: false,
      enableHiding: false,
    },
    {
      accessorKey: "updatedAt",
      header: ({ column }) => (
        <DataTableColumnHeader
          column={column}
          title={t("fields.modified.label")}
        />
      ),
      cell: ({ row }) => (
        <Tooltip>
          <TooltipTrigger
            render={
              <span
                className="whitespace-nowrap text-muted-foreground text-sm"
                suppressHydrationWarning
              >
                {formatRelativeTime(row.original.updatedAt)}
              </span>
            }
          />
          <TooltipContent>
            <p>{formatDate(row.original.updatedAt, { locale })}</p>
          </TooltipContent>
        </Tooltip>
      ),
      size: 120,
      enableSorting: true,
      meta: {
        label: t("fields.modified.label"),
      },
      enableHiding: false,
    },
    {
      id: "actions",
      header: () => <span className="sr-only">{t("actions.actions")}</span>,
      cell: ({ row }) => (
        <FlowRowActions
          invalidateFlows={invalidateFlows}
          row={row}
          setRowAction={setRowAction}
          t={t}
        />
      ),
      size: 50,
      enableSorting: false,
      enableHiding: false,
    },
  ]
}

const relativeTimeFormat = new Intl.RelativeTimeFormat("pt-BR", {
  numeric: "auto",
  style: "short",
})

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 60 * 60 * 24 * 365],
  ["month", 60 * 60 * 24 * 30],
  ["week", 60 * 60 * 24 * 7],
  ["day", 60 * 60 * 24],
  ["hour", 60 * 60],
  ["minute", 60],
]

/** "há 2 h", "ontem", "há 3 sem." — pt-BR, like the rest of DarkChat. */
export function formatRelativeTime(value: Date | string | null | undefined) {
  if (!value) {
    return "—"
  }
  const date = value instanceof Date ? value : new Date(value)
  const seconds = Math.round((date.getTime() - Date.now()) / 1000)
  for (const [unit, size] of RELATIVE_UNITS) {
    if (Math.abs(seconds) >= size) {
      return relativeTimeFormat.format(Math.round(seconds / size), unit)
    }
  }
  return "agora mesmo"
}

function FlowStatusCell({
  flow,
  invalidateFlows,
}: {
  flow: FlowResource
  invalidateFlows: () => void
}) {
  const router = useRouter()
  const [active, setActive] = useState(flow.active)
  useEffect(() => setActive(flow.active), [flow.active])

  const { execute, isPending } = useAction(
    updateFlowAction.bind(null, flow.workspaceId, flow.id),
    {
      onSuccess: ({ input }) => {
        const next = Boolean(input.active)
        flow.active = next
        setActive(next)
        toast.success(next ? "Automação ativada" : "Automação pausada")
        invalidateFlows()
        // Refreshes the counts and the Ativas/Pausadas filter.
        router.refresh()
      },
      onError: ({ error }) => {
        toast.error(error.serverError ?? "Não foi possível mudar o status.")
      },
    },
  )

  return (
    <div className="flex items-center gap-2">
      <Switch
        aria-label={active ? "Pausar automação" : "Ativar automação"}
        checked={active}
        disabled={isPending}
        onCheckedChange={(value) => execute({ active: value })}
      />
      <FlowStatusBadge active={active} />
    </div>
  )
}

export function FlowStatusBadge({ active }: { active: boolean }) {
  return active ? (
    <Badge className="border-transparent bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
      <span className="size-1.5 rounded-full bg-current" />
      Ativa
    </Badge>
  ) : (
    <Badge className="text-muted-foreground" variant="outline">
      <span className="size-1.5 rounded-full bg-current opacity-60" />
      Pausada
    </Badge>
  )
}

const CHANNEL_LABEL: Record<string, string> = {
  messenger: "Facebook",
  threads: "Threads",
  tiktok: "TikTok",
}

const TRIGGER_META: Record<
  FlowTriggerSummary["kind"],
  { icon: LucideIcon; label: string; anyLabel: string | null }
> = {
  comment: {
    icon: MessageSquareTextIcon,
    label: "Comentário",
    anyLabel: "qualquer comentário",
  },
  liveComment: {
    icon: RadioIcon,
    label: "Comentário em Live",
    anyLabel: null,
  },
  storyReply: {
    icon: ReplyIcon,
    label: "Resposta a story",
    anyLabel: null,
  },
  storyMention: {
    icon: AtSignIcon,
    label: "Menção nos stories",
    anyLabel: null,
  },
  keyword: {
    icon: SendIcon,
    label: "DM com palavra-chave",
    anyLabel: null,
  },
  outboundKeyword: {
    icon: MegaphoneIcon,
    label: "Palavra-chave da página",
    anyLabel: null,
  },
}

function describeTrigger(trigger: FlowTriggerSummary) {
  const meta = TRIGGER_META[trigger.kind]
  const channel = trigger.channel ? CHANNEL_LABEL[trigger.channel] : undefined
  const base = channel ? `${meta.label} (${channel})` : meta.label
  const [first, ...rest] = trigger.keywords
  let detail: string | null = null
  if (first) {
    detail = rest.length > 0 ? `"${first}" +${rest.length}` : `"${first}"`
  } else if (trigger.anyKeyword) {
    detail = meta.anyLabel
  }
  return {
    icon: meta.icon,
    short: detail ? `${base}: ${detail}` : base,
    full: [
      base,
      trigger.keywords.length > 0
        ? `Palavras-chave: ${trigger.keywords.join(", ")}`
        : null,
      trigger.isActive ? null : "Gatilho pausado",
    ]
      .filter(Boolean)
      .join(" · "),
  }
}

const MAX_VISIBLE_TRIGGERS = 2

export function FlowTriggerChips({
  triggers,
}: {
  triggers: FlowTriggerSummary[] | null
}) {
  if (triggers === null) {
    return null
  }
  if (triggers.length === 0) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <span className="inline-flex w-fit items-center gap-1 rounded-md border border-dashed px-1.5 py-0.5 text-muted-foreground text-xs">
              <ZapOffIcon className="size-3" />
              Sem gatilho
            </span>
          }
        />
        <TooltipContent className="max-w-64">
          <p>
            Nenhum comentário, story ou palavra-chave inicia esta automação. Ela
            ainda pode ser chamada por outro fluxo, link ou sequência.
          </p>
        </TooltipContent>
      </Tooltip>
    )
  }

  const visible = triggers.slice(0, MAX_VISIBLE_TRIGGERS)
  const hidden = triggers.slice(MAX_VISIBLE_TRIGGERS)

  return (
    <div className="flex min-w-0 flex-wrap items-center gap-1">
      {visible.map((trigger) => {
        const { icon: Icon, short, full } = describeTrigger(trigger)
        return (
          <Tooltip key={`${trigger.kind}-${trigger.id}`}>
            <TooltipTrigger
              render={
                <span
                  className={cn(
                    "inline-flex min-w-0 max-w-64 items-center gap-1 rounded-md bg-primary/10 px-1.5 py-0.5 text-primary text-xs",
                    !trigger.isActive && "bg-muted text-muted-foreground",
                  )}
                >
                  <Icon className="size-3 shrink-0" />
                  <span className="truncate">{short}</span>
                </span>
              }
            />
            <TooltipContent className="max-w-72">
              <p>{full}</p>
            </TooltipContent>
          </Tooltip>
        )
      })}
      {hidden.length > 0 && (
        <Tooltip>
          <TooltipTrigger
            render={
              <span className="rounded-md bg-muted px-1.5 py-0.5 text-muted-foreground text-xs">
                +{hidden.length}
              </span>
            }
          />
          <TooltipContent className="max-w-72">
            {hidden.map((trigger) => (
              <p key={`${trigger.kind}-${trigger.id}`}>
                {describeTrigger(trigger).full}
              </p>
            ))}
          </TooltipContent>
        </Tooltip>
      )}
    </div>
  )
}

/**
 * A copy installed from a View-only template can not be renamed, duplicated or
 * exported (the server refuses all three), so those entries are disabled.
 * Delete is disabled when the template does not allow deleting the copy; move
 * always stays available.
 *
 * "Mostrar no Live Chat" (`enableInInbox`) lives here rather than in its own
 * column: it is a rarely changed setting, and as a column it read like a
 * second on/off status next to the real one.
 */
export function FlowRowActions({
  row,
  setRowAction,
  invalidateFlows,
  t,
}: {
  row: Row<FlowResource>
  setRowAction: GetColumnsProps["setRowAction"]
  invalidateFlows: () => void
  t: GetColumnsProps["t"]
}) {
  const locked = useIsLocked(row.original.id)
  const undeletable = useIsUndeletable(row.original.id)
  const [inInbox, setInInbox] = useState(row.original.enableInInbox)
  useEffect(
    () => setInInbox(row.original.enableInInbox),
    [row.original.enableInInbox],
  )

  const { execute: updateInbox, isPending: inboxPending } = useAction(
    updateFlowAction.bind(null, row.original.workspaceId, row.original.id),
    {
      onSuccess: ({ input }) => {
        const next = Boolean(input.enableInInbox)
        row.original.enableInInbox = next
        setInInbox(next)
        toast.success(
          next ? "Agora aparece no Live Chat" : "Não aparece mais no Live Chat",
        )
        invalidateFlows()
      },
      onError: ({ error }) => {
        toast.error(error.serverError ?? "Não foi possível salvar.")
      },
    },
  )

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <Button
            aria-label="Abrir menu da automação"
            className="flex size-8 p-0 data-[state=open]:bg-muted"
            variant="ghost"
          >
            <EllipsisVerticalIcon aria-hidden="true" className="size-4" />
          </Button>
        }
      />
      <DropdownMenuContent align="end" className="w-60">
        <DropdownMenuItem
          disabled={locked}
          onClick={() => setRowAction({ row, variant: "rename" })}
        >
          <TextIcon />
          {t("actions.rename")}
        </DropdownMenuItem>
        <DropdownMenuItem
          onClick={() => setRowAction({ row, variant: "move" })}
        >
          <FolderUpIcon />
          {t("actions.move")}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={locked}
          onClick={() => setRowAction({ row, variant: "duplicate" })}
        >
          <CopyPlus />
          {t("actions.duplicate")}
        </DropdownMenuItem>
        <DropdownMenuItem
          disabled={locked}
          onClick={() => {
            downloadFlowExport(row.original, t)
          }}
        >
          <DownloadIcon />
          {t("actions.export")}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuCheckboxItem
          checked={inInbox}
          disabled={inboxPending}
          onCheckedChange={(value) =>
            updateInbox({ enableInInbox: Boolean(value) })
          }
        >
          <div className="flex flex-col">
            <span>Mostrar no Live Chat</span>
            <span className="text-muted-foreground text-xs">
              Atendentes podem iniciar este fluxo numa conversa
            </span>
          </div>
        </DropdownMenuCheckboxItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem
          disabled={undeletable}
          onClick={() => setRowAction({ row, variant: "delete" })}
          variant="destructive"
        >
          <Trash />
          {t("actions.delete")}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}

/** DarkChat: header of a usage column, with its counting rule on hover. */
function FlowStatHeader({ title, hint }: { title: string; hint: string }) {
  return (
    <Tooltip>
      <TooltipTrigger
        render={<span className="cursor-help whitespace-nowrap">{title}</span>}
      />
      <TooltipContent>
        <p className="max-w-60">{hint}</p>
      </TooltipContent>
    </Tooltip>
  )
}

/** DarkChat: one usage number of a flow; "—" when the lookup failed. */
function FlowStatValue({
  stats,
  flowId,
  field,
  locale,
}: {
  stats: FlowRunStatsByFlowId | null
  flowId: string
  field: keyof FlowRunStats
  locale: string
}) {
  if (!stats) {
    return <span className="text-muted-foreground text-sm">—</span>
  }
  const value = stats[flowId]?.[field] ?? 0
  return (
    <span className="text-sm tabular-nums">{value.toLocaleString(locale)}</span>
  )
}
