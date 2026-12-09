import {
  TEMPLATE_MANAGE_PERMISSION,
  templateService,
} from "@chatbotx.io/business"
import { Button } from "@chatbotx.io/ui/components/ui/button"
import { getIdFromParams } from "@chatbotx.io/utils"
import { LayoutTemplateIcon, StoreIcon } from "lucide-react"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getTranslations } from "next-intl/server"
import { AppBreadcrumb } from "@/components/app-breadcrumb"
import { CreateTemplateDialog } from "@/features/templates/components/create-template-dialog"
import { TemplatesTable } from "@/features/templates/components/templates-table"
import { TemplatesTabs } from "@/features/templates/components/templates-tabs"
import { requireWorkspacePermission } from "@/lib/auth/require-workspace-permission"

export default async function TemplatesPage({
  params,
}: {
  params: Promise<{ workspaceId: string }>
}) {
  const workspaceId = getIdFromParams(await params, "workspaceId")
  if (!workspaceId) {
    return notFound()
  }

  const member = await requireWorkspacePermission(
    workspaceId,
    TEMPLATE_MANAGE_PERMISSION,
  )

  const t = await getTranslations()
  const templates = await templateService.list(workspaceId)

  return (
    <div className="flex flex-col gap-4">
      <AppBreadcrumb
        items={[
          { label: "Início", href: `/space/${workspaceId}/dashboard` },
          { label: t("templates.title"), href: "" },
        ]}
      />
      <TemplatesTabs
        active="mine"
        permissions={member.targetWorkspaceMember.permissions}
        workspaceId={workspaceId}
      />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1">
          <h1 className="font-semibold text-xl tracking-tight">
            {t("templates.title")}
          </h1>
          <p className="max-w-2xl text-muted-foreground text-sm">
            Empacote automações deste espaço (fluxos, gatilhos, campos e tags)
            para reaproveitar em outros espaços ou compartilhar por link.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            nativeButton={false}
            render={<Link href="/store" />}
            variant="outline"
          >
            <StoreIcon aria-hidden />
            Explorar loja de templates
          </Button>
          {templates.length > 0 ? (
            <CreateTemplateDialog workspaceId={workspaceId} />
          ) : null}
        </div>
      </div>
      {templates.length === 0 ? (
        <div className="flex flex-col items-center gap-4 rounded-xl border border-dashed bg-card px-6 py-14 text-center">
          <span className="flex size-12 items-center justify-center rounded-full bg-primary/10 text-primary">
            <LayoutTemplateIcon aria-hidden className="size-6" />
          </span>
          <div className="space-y-1">
            <p className="font-semibold">Nenhum template criado ainda</p>
            <p className="max-w-md text-muted-foreground text-sm">
              Crie um template a partir das automações deste espaço, ou explore
              a loja para instalar um modelo pronto.
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            <CreateTemplateDialog workspaceId={workspaceId} />
            <Button
              nativeButton={false}
              render={<Link href="/store" />}
              variant="outline"
            >
              <StoreIcon aria-hidden />
              Explorar loja de templates
            </Button>
          </div>
        </div>
      ) : (
        <TemplatesTable templates={templates} workspaceId={workspaceId} />
      )}
    </div>
  )
}
