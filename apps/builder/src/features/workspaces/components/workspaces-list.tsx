import { isWorkspaceScheduledForDeletion } from "@chatbotx.io/business"
import {
  Avatar,
  AvatarFallback,
  AvatarImage,
} from "@chatbotx.io/ui/components/ui/avatar"
import { Badge } from "@chatbotx.io/ui/components/ui/badge"
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@chatbotx.io/ui/components/ui/tooltip"
import { cn } from "@chatbotx.io/ui/lib/utils"
import { channelTypes } from "@chatbotx.io/utils/channel"
import { ArrowRightIcon, CrownIcon, PlusIcon, UnplugIcon } from "lucide-react"
import Link from "next/link"
import { getTranslations } from "next-intl/server"
import { UpgradePlanButton } from "@/enterprise/features/billing/upgrade-plan-dialog"
import { isCloud } from "@/env"
import { INBOX_ICON_CONFIG } from "@/features/inboxes/components/inbox-icon"
import { getTenantSettings } from "@/features/tenant/utils"
import { formatScheduleTime, getWorkspaceLogoUrl } from "../helpers"
import type { WorkspaceResource } from "../schema/resource"
import { WorkspaceStatusSwitch } from "./workspace-status-switch"

/** One connected channel of a workspace, as summarized for its card. */
export type WorkspaceChannelSummary = {
  workspaceId: string
  channel: string
  name: string
  username: string | null
}

type WorkspacesListProps = {
  user: {
    name: string | null
    email: string
    image: string | null
  }
  workspaces: WorkspaceResource[]
  isAtLimit?: boolean
  blocked?: boolean
  /** Why creation is blocked; picks the create-card copy. Defaults to the plan/trial message. */
  reason?: "status" | "mac" | null
  ownerWorkspaceIds?: string[]
  superAdminWorkspaceIds?: string[]
  /** Connected channels of every listed workspace (smtp excluded). */
  channels?: WorkspaceChannelSummary[]
}

const CARD_STYLES =
  "group relative flex h-full min-h-[184px] flex-col overflow-hidden rounded-xl border bg-card text-card-foreground shadow-xs transition-all duration-200"

/**
 * Where "Criar espaço de trabalho" leads. DarkChat has no blank-workspace
 * form: a new workspace is created by connecting its first channel, and
 * `/channels/create` without a `workspaceId` is exactly that flow.
 */
export const CREATE_WORKSPACE_HREF = "/channels/create"

type CreateWorkspaceCardProps = {
  disabled?: boolean
  disabledReason?: string
}

const CreateWorkspaceCard = ({
  disabled,
  disabledReason,
}: CreateWorkspaceCardProps) => {
  const body = (
    <>
      <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
        <PlusIcon aria-hidden className="size-6" />
      </span>
      <span className="font-semibold text-sm">Criar espaço de trabalho</span>
      <span className="max-w-[16rem] text-muted-foreground text-xs">
        Conecte uma conta do Instagram (ou outro canal) para começar um novo
        espaço.
      </span>
    </>
  )

  if (disabled) {
    return (
      <Tooltip>
        <TooltipTrigger
          render={
            <div
              aria-disabled
              className={cn(
                CARD_STYLES,
                "cursor-not-allowed items-center justify-center gap-2 border-dashed p-5 text-center opacity-60",
              )}
            >
              {body}
            </div>
          }
        />
        {disabledReason ? (
          <TooltipContent>{disabledReason}</TooltipContent>
        ) : null}
      </Tooltip>
    )
  }

  return (
    <Link
      className={cn(
        CARD_STYLES,
        "items-center justify-center gap-2 border-dashed bg-primary/[0.03] p-5 text-center outline-none hover:border-primary/50 hover:bg-primary/[0.06] focus-visible:ring-2 focus-visible:ring-ring",
      )}
      href={CREATE_WORKSPACE_HREF}
    >
      {body}
    </Link>
  )
}

type Role = "owner" | "admin" | "member"

const ROLE_LABEL: Record<Role, string> = {
  owner: "Proprietário",
  admin: "Administrador",
  member: "Membro",
}

function ChannelLine({ channels }: { channels: WorkspaceChannelSummary[] }) {
  if (channels.length === 0) {
    return (
      <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
        <UnplugIcon aria-hidden className="size-3.5" />
        Nenhum canal conectado
      </span>
    )
  }

  // Instagram first: it is what DarkChat is used for.
  const sorted = [...channels].sort(
    (a, b) =>
      Number(b.channel === "instagram") - Number(a.channel === "instagram"),
  )
  const shown = sorted.slice(0, 2)
  const rest = sorted.length - shown.length

  return (
    <ul className="flex min-w-0 flex-col gap-1">
      {shown.map((channel) => {
        const parsed = channelTypes.safeParse(channel.channel)
        const config = parsed.success ? INBOX_ICON_CONFIG[parsed.data] : null
        const label = channel.username ? `@${channel.username}` : channel.name
        return (
          <li
            className="flex min-w-0 items-center gap-1.5 text-xs"
            key={`${channel.channel}-${channel.name}-${channel.username}`}
          >
            {config ? (
              <config.Icon
                aria-hidden
                className={cn("size-3.5 shrink-0", config.iconClassName)}
                {...(config.fill !== undefined && { fill: config.fill })}
              />
            ) : null}
            <span className="truncate" title={label}>
              {label}
            </span>
          </li>
        )
      })}
      {rest > 0 ? (
        <li className="text-muted-foreground text-xs">
          + {rest} {rest === 1 ? "canal" : "canais"}
        </li>
      ) : null}
    </ul>
  )
}

type WorkspaceCardProps = {
  workspace: WorkspaceResource
  role: Role
  logoUrl: string | undefined
  channels: WorkspaceChannelSummary[]
  canManageStatus: boolean
  t: Awaited<ReturnType<typeof getTranslations>>
}

const WorkspaceCard = ({
  workspace,
  role,
  logoUrl,
  channels,
  canManageStatus,
  t,
}: WorkspaceCardProps) => {
  const name = workspace.name ?? ""
  const firstLetter = name[0]?.toUpperCase() ?? ""
  const href = `/space/${workspace.id}`
  const isScheduledForDeletion = isWorkspaceScheduledForDeletion(workspace)
  const activeHours =
    workspace.isActive && workspace.startTime && workspace.endTime
      ? t("workspace.schedule.activeHours", {
          startTime: formatScheduleTime(workspace.startTime),
          endTime: formatScheduleTime(workspace.endTime),
        })
      : null

  return (
    <div
      className={cn(
        CARD_STYLES,
        "focus-within:ring-2 focus-within:ring-ring hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md",
      )}
    >
      <Link
        aria-label={`Abrir ${name}`}
        className="flex flex-1 flex-col gap-3 p-4 outline-none"
        href={href}
        title={name}
      >
        <div className="flex items-start gap-3">
          <Avatar className="size-11 shrink-0 rounded-lg border">
            <AvatarImage alt="" src={logoUrl ?? ""} />
            <AvatarFallback className="rounded-lg font-semibold text-base">
              {firstLetter}
            </AvatarFallback>
          </Avatar>
          <div className="flex min-w-0 flex-1 flex-col gap-1">
            <span className="line-clamp-2 font-semibold text-sm leading-snug">
              {name}
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              <Badge
                className="h-5 px-1.5 font-medium text-[10px]"
                variant={role === "owner" ? "secondary" : "outline"}
              >
                {ROLE_LABEL[role]}
              </Badge>
              {isScheduledForDeletion ? (
                <Badge
                  className="h-5 px-1.5 font-medium text-[10px]"
                  variant="destructive"
                >
                  {workspace.purgeStartedAt
                    ? t("workspace.deletion.purging")
                    : t("workspace.deletion.badge")}
                </Badge>
              ) : null}
            </div>
          </div>
        </div>
        <ChannelLine channels={channels} />
      </Link>

      <div className="flex items-center justify-between gap-3 border-t px-4 py-2.5">
        <div className="flex min-w-0 flex-col">
          <WorkspaceStatusSwitch
            canManageStatus={canManageStatus}
            workspace={{
              id: workspace.id,
              isActive: workspace.isActive,
              startTime: workspace.startTime,
              endTime: workspace.endTime,
              scheduledDeletionAt: workspace.scheduledDeletionAt,
            }}
          />
          {activeHours ? (
            <span className="truncate ps-8 text-[11px] text-muted-foreground">
              {activeHours}
            </span>
          ) : null}
        </div>
        <Link
          className="inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-1 font-medium text-primary text-xs outline-none transition-colors hover:bg-primary/10 focus-visible:ring-2 focus-visible:ring-ring"
          href={href}
          tabIndex={-1}
        >
          Abrir
          <ArrowRightIcon aria-hidden className="size-3.5" />
        </Link>
      </div>
    </div>
  )
}

const WorkspacesList = async ({
  user,
  workspaces,
  isAtLimit = false,
  blocked = false,
  reason,
  ownerWorkspaceIds = [],
  superAdminWorkspaceIds = [],
  channels = [],
}: WorkspacesListProps) => {
  const [t, { storageUrl }] = await Promise.all([
    getTranslations(),
    getTenantSettings(),
  ])
  const ownerIds = new Set(ownerWorkspaceIds)
  const superAdminIds = new Set(superAdminWorkspaceIds)
  const channelsByWorkspace = new Map<string, WorkspaceChannelSummary[]>()
  for (const channel of channels) {
    const list = channelsByWorkspace.get(channel.workspaceId) ?? []
    list.push(channel)
    channelsByWorkspace.set(channel.workspaceId, list)
  }
  const roleOf = (workspaceId: string): Role => {
    if (ownerIds.has(workspaceId)) {
      return "owner"
    }
    return superAdminIds.has(workspaceId) ? "admin" : "member"
  }

  const greetingName = user.name?.trim() || user.email
  const count = workspaces.length

  return (
    <main className="flex min-w-0 flex-1 flex-col">
      <header className="flex shrink-0 flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-1">
          <h1 className="font-semibold text-2xl tracking-tight">
            Seus espaços de trabalho
          </h1>
          <p className="text-muted-foreground text-sm">
            Olá, {greetingName}. Escolha um espaço para abrir ou crie um novo.
            {count > 0 ? (
              <span className="tabular-nums">
                {" "}
                · {count} {count === 1 ? "espaço" : "espaços"}
              </span>
            ) : null}
          </p>
        </div>
        {isAtLimit && isCloud() && (
          <UpgradePlanButton size="sm" variant="outline">
            <CrownIcon aria-hidden className="size-3.5" />
            {t("actions.upgradePlan")}
          </UpgradePlanButton>
        )}
      </header>

      {/* CaveChat: workspaces are unlimited on every edition, so the create
          card is always offered (upstream hid it on community once one
          existed). Plan limits (cloud) still disable it via isAtLimit. */}
      <ul className="mt-6 grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-2 xl:grid-cols-3">
        {workspaces.map((workspace) => (
          <li className="list-none" key={workspace.id}>
            <WorkspaceCard
              canManageStatus={superAdminIds.has(workspace.id)}
              channels={channelsByWorkspace.get(workspace.id) ?? []}
              logoUrl={getWorkspaceLogoUrl(workspace, storageUrl)}
              role={roleOf(workspace.id)}
              t={t}
              workspace={workspace}
            />
          </li>
        ))}
        <li className="list-none">
          <CreateWorkspaceCard
            disabled={isAtLimit || blocked}
            disabledReason={
              blocked
                ? t(
                    reason === "mac"
                      ? "billing.macLimitReached.createDisabled"
                      : "billing.trialExpired.createDisabled",
                    { feature: t("fields.workspace.label") },
                  )
                : t("billing.limitReached.workspaces")
            }
          />
        </li>
      </ul>
    </main>
  )
}

export default WorkspacesList
