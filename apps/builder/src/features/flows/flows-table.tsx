"use client"

import { DataTable } from "@chatbotx.io/ui/components/data-table/data-table"
import { DataTableSkeleton } from "@chatbotx.io/ui/components/data-table/data-table-skeleton"
import { DataTableToolbar } from "@chatbotx.io/ui/components/data-table/data-table-toolbar"
import { Button, buttonVariants } from "@chatbotx.io/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@chatbotx.io/ui/components/ui/card"
import { Checkbox } from "@chatbotx.io/ui/components/ui/checkbox"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@chatbotx.io/ui/components/ui/dropdown-menu"
import { useDataTable } from "@chatbotx.io/ui/hooks/use-data-table"
import { cn } from "@chatbotx.io/ui/lib/utils"
import type { DataTableRowAction } from "@chatbotx.io/ui/types/data-table"
import { flexRender, type Row } from "@tanstack/react-table"
import {
  BotIcon,
  HistoryIcon,
  LayoutTemplateIcon,
  MoreHorizontalIcon,
  PlusIcon,
  SearchXIcon,
  TriangleAlertIcon,
} from "lucide-react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useLocale, useTranslations } from "next-intl"
import { parseAsBoolean, parseAsInteger, useQueryStates } from "nuqs"
import { Suspense, use, useMemo, useState } from "react"
import { useInvalidateFlows } from "@/features/flows/provider/flow-hook"
import { FolderBarSlot } from "@/features/folders/folder-bar-slot"
import { TemplateLockedList } from "@/features/templates/components/lock-context"
import { ChangeFolderDialog } from "../folders/change-folder"
import { CreateFlowDialog } from "./create-flow-dialog"
import { DeleteFlowsDialog } from "./delete-flow-dialog"
import { DuplicateFlowDialog } from "./duplicate-flow-dialog"
import { getFlowColumns } from "./flows-table-columns"
import { FlowsTableToolbarActions } from "./flows-table-toolbar-actions"
import { ImportFlowDialog } from "./import-flow-dialog"
import type { listFlowsRSC } from "./queries"
import type {
  FlowRunStatsByFlowId,
  FlowStatusCounts,
  FlowTriggersByFlowId,
} from "./queries/flow-list-types"
import { RenameFlowDialog } from "./react-flow/components/rename-flow"
import type { FlowResource } from "./schema/resource"

type FlowsTableProps = {
  promises: Promise<
    [
      Awaited<ReturnType<typeof listFlowsRSC>>,
      FlowTriggersByFlowId | null,
      FlowStatusCounts | null,
      FlowRunStatsByFlowId | null,
    ]
  >
  workspaceId: string
  folderId: string | null
}

type StatusFilter = "all" | "active" | "paused"

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Todas" },
  { value: "active", label: "Ativas" },
  { value: "paused", label: "Pausadas" },
]

/**
 * Status filter. The list is paginated on the server, so the filter goes
 * through the `active` search param `listFlowsRSC` already understands —
 * filtering only the 10 rows on screen would hide flows on later pages.
 */
function useStatusFilter() {
  const [{ active }, setParams] = useQueryStates(
    { active: parseAsBoolean, page: parseAsInteger },
    { shallow: false },
  )
  let value: StatusFilter = "all"
  if (active === true) {
    value = "active"
  } else if (active === false) {
    value = "paused"
  }
  const setValue = (next: StatusFilter) => {
    setParams({
      active: next === "all" ? null : next === "active",
      page: null,
    })
  }
  return [value, setValue] as const
}

function StatusSegmentedControl({
  value,
  onChange,
}: {
  value: StatusFilter
  onChange: (value: StatusFilter) => void
}) {
  return (
    <fieldset
      aria-label="Filtrar por status"
      className="inline-flex h-8 items-center rounded-md border bg-muted/40 p-0.5"
    >
      {STATUS_OPTIONS.map((option) => (
        <button
          aria-pressed={value === option.value}
          className={cn(
            "h-full rounded-sm px-3 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
            value === option.value
              ? "bg-background font-medium text-foreground shadow-xs"
              : "text-muted-foreground hover:text-foreground",
          )}
          key={option.value}
          onClick={() => onChange(option.value)}
          type="button"
        >
          {option.label}
        </button>
      ))}
    </fieldset>
  )
}

function FlowsCountLine({ counts }: { counts: FlowStatusCounts | null }) {
  if (!counts) {
    return null
  }
  const { total, active } = counts
  return (
    <p className="text-muted-foreground text-sm">
      <span className="font-medium text-foreground">{total}</span>{" "}
      {total === 1 ? "automação" : "automações"}
      {" · "}
      <span className="font-medium text-emerald-600 dark:text-emerald-400">
        {active}
      </span>{" "}
      {active === 1 ? "ativa" : "ativas"}
    </p>
  )
}

function FlowsEmptyState({
  variant,
  workspaceId,
  folderId,
  onClearFilters,
}: {
  variant: "noFlows" | "noResults"
  workspaceId: string
  folderId: string | null
  onClearFilters: () => void
}) {
  const Icon = variant === "noFlows" ? BotIcon : SearchXIcon
  return (
    <div className="flex flex-col items-center justify-center gap-3 rounded-lg border border-dashed px-6 py-14 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <Icon className="size-6" />
      </span>
      <div className="space-y-1">
        <p className="font-medium">
          {variant === "noFlows"
            ? "Nenhuma automação nesta pasta"
            : "Nenhuma automação encontrada"}
        </p>
        <p className="max-w-sm text-muted-foreground text-sm">
          {variant === "noFlows"
            ? "Se você usa pastas, abra uma delas acima para ver as automações. Ou crie uma nova, do zero ou a partir de um template."
            : "Nenhuma automação bate com a busca ou o filtro de status."}
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-center gap-2">
        {variant === "noResults" ? (
          <Button onClick={onClearFilters} size="sm" variant="outline">
            Limpar filtros
          </Button>
        ) : (
          <Link
            className={buttonVariants({ variant: "outline", size: "sm" })}
            href={`/space/${workspaceId}/templates`}
          >
            <LayoutTemplateIcon className="size-4" />
            Ver templates
          </Link>
        )}
        <CreateFlowDialog
          folderId={folderId}
          trigger={
            <Button size="sm">
              <PlusIcon />
              Nova automação
            </Button>
          }
          workspaceId={workspaceId}
        />
      </div>
    </div>
  )
}

/** Mobile card: name, trigger chips and status first, like the table row. */
function FlowMobileCard({ row }: { row: Row<FlowResource> }) {
  const cells = new Map(
    row.getVisibleCells().map((cell) => [cell.column.id, cell] as const),
  )
  const render = (id: string) => {
    const cell = cells.get(id)
    return cell
      ? flexRender(cell.column.columnDef.cell, cell.getContext())
      : null
  }
  return (
    <div className="flex flex-col gap-3 rounded-md border p-3">
      <div className="flex items-start gap-2">
        <Checkbox
          aria-label="Selecionar automação"
          checked={row.getIsSelected()}
          className="mt-1"
          onCheckedChange={(value) => row.toggleSelected(Boolean(value))}
        />
        <div className="min-w-0 flex-1">{render("name")}</div>
        {render("actions")}
      </div>
      <div className="flex items-center justify-between gap-2">
        {render("status")}
        {render("updatedAt")}
      </div>
    </div>
  )
}

function FlowsTableContent({
  promises,
  workspaceId,
  folderId,
}: FlowsTableProps) {
  const t = useTranslations()
  const locale = useLocale()
  const router = useRouter()
  const invalidateFlows = useInvalidateFlows()

  const [{ data, pageCount }, triggersByFlowId, counts, runStatsByFlowId] =
    use(promises)
  const [statusFilter, setStatusFilter] = useStatusFilter()

  const [rowAction, setRowAction] =
    useState<DataTableRowAction<FlowResource> | null>(null)
  const columns = useMemo(
    () =>
      getFlowColumns({
        t,
        setRowAction,
        locale,
        invalidateFlows,
        triggersByFlowId,
        runStatsByFlowId,
      }),
    [t, locale, invalidateFlows, triggersByFlowId, runStatsByFlowId],
  )

  const { table } = useDataTable({
    data,
    columns,
    pageCount,
    initialState: {
      sorting: [{ id: "updatedAt", desc: true }],
      columnPinning: { right: ["actions"] },
    },
    getRowId: (originalRow) => originalRow.id,
    shallow: false,
    clearOnDefault: true,
  })

  const hasNameFilter = table.getState().columnFilters.length > 0
  const isFiltered = hasNameFilter || statusFilter !== "all"
  // Counts are folder-wide, so an out-of-range page does not read as "no flows".
  const hasNoFlowsAtAll =
    data.length === 0 && !isFiltered && (counts ? counts.total === 0 : true)

  const clearFilters = () => {
    table.resetColumnFilters()
    setStatusFilter("all")
  }

  return (
    <>
      {hasNoFlowsAtAll ? (
        <div className="flex flex-col gap-3">
          <div className="flex justify-end">
            <ImportFlowDialog folderId={folderId} workspaceId={workspaceId} />
          </div>
          <FlowsEmptyState
            folderId={folderId}
            onClearFilters={clearFilters}
            variant="noFlows"
            workspaceId={workspaceId}
          />
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <FlowsCountLine counts={counts} />
            <StatusSegmentedControl
              onChange={setStatusFilter}
              value={statusFilter}
            />
          </div>

          <DataTableToolbar table={table}>
            <FlowsTableToolbarActions
              setRowAction={setRowAction}
              table={table}
              workspaceId={workspaceId}
            />
            <ImportFlowDialog folderId={folderId} workspaceId={workspaceId} />
            <DropdownMenu>
              <DropdownMenuTrigger
                render={
                  <Button
                    aria-label="Mais opções"
                    className="size-8 p-0"
                    size="sm"
                    variant="outline"
                  >
                    <MoreHorizontalIcon className="size-4" />
                  </Button>
                }
              />
              <DropdownMenuContent align="end" className="w-56">
                <DropdownMenuItem
                  render={
                    <Link
                      href={`/space/${workspaceId}/flows/import/histories`}
                    />
                  }
                >
                  <HistoryIcon />
                  Histórico de importações
                </DropdownMenuItem>
                <DropdownMenuItem
                  render={<Link href={`/space/${workspaceId}/error-logs`} />}
                >
                  <TriangleAlertIcon />
                  Logs de erros
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
            <CreateFlowDialog folderId={folderId} workspaceId={workspaceId} />
          </DataTableToolbar>

          {data.length === 0 ? (
            <FlowsEmptyState
              folderId={folderId}
              onClearFilters={clearFilters}
              variant="noResults"
              workspaceId={workspaceId}
            />
          ) : (
            <TemplateLockedList
              resourceKind="flow"
              rows={data}
              workspaceId={workspaceId}
            >
              <DataTable
                mobileCard={(row) => <FlowMobileCard row={row} />}
                table={table}
              />
            </TemplateLockedList>
          )}
        </div>
      )}

      <DeleteFlowsDialog
        flows={rowAction?.row.original ? [rowAction?.row.original] : []}
        onOpenChange={() => setRowAction(null)}
        onSuccess={() => {
          rowAction?.row.toggleSelected(false)
          invalidateFlows()
          router.refresh()
        }}
        open={rowAction?.variant === "delete"}
        showTrigger={false}
        workspaceId={workspaceId}
      />

      <DuplicateFlowDialog
        flow={rowAction?.row.original || null}
        onOpenChange={() => setRowAction(null)}
        onSuccess={() => {
          invalidateFlows()
          router.refresh()
        }}
        open={rowAction?.variant === "duplicate"}
        workspaceId={workspaceId}
      />

      <RenameFlowDialog
        flow={rowAction?.row.original || null}
        onOpenChange={() => setRowAction(null)}
        open={rowAction?.variant === "rename"}
      />

      <ChangeFolderDialog
        currentFolderId={rowAction?.row.original?.folderId || null}
        folderType="flow"
        modelIds={rowAction?.row.original ? [rowAction?.row.original.id] : null}
        onOpenChange={() => setRowAction(null)}
        onSuccess={invalidateFlows}
        open={rowAction?.variant === "move"}
        workspaceId={workspaceId}
      />
    </>
  )
}

export function FlowsTable(props: FlowsTableProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle className="font-bold text-xl">Automações</CardTitle>
        <CardDescription>
          Fluxos que respondem comentários e DMs automaticamente.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-3">
        {/* Compact folder bar: the shared ListFolders is used by other
            sections too, so it is tightened here instead of in place. */}
        <div className="[&_.h-9]:h-8 [&_.mb-4]:mb-0 [&_.pb-4]:pb-3 [&_.w-50]:w-auto [&_.w-50]:max-w-52">
          <FolderBarSlot />
        </div>
        <Suspense fallback={<DataTableSkeleton columnCount={5} />}>
          <FlowsTableContent {...props} />
        </Suspense>
      </CardContent>
    </Card>
  )
}
