"use client"

import { Loader2Icon, RefreshCwIcon } from "lucide-react"
import { useTranslations } from "next-intl"
import { useAction } from "next-safe-action/hooks"
import { toast } from "sonner"
import { refreshAllChannelTokensAction } from "@/features/workspaces/actions/refresh-all-channel-tokens.action"

/**
 * DarkChat: "Recarregar permissões" do menu do avatar — mesma ação de
 * "Atualizar todas as permissões" (renova os tokens dos canais), em texto
 * menor e apagado, porque é raro precisar.
 */
export function ReloadPermissionsMenuItem() {
  const t = useTranslations()

  const { execute, isPending } = useAction(refreshAllChannelTokensAction, {
    onSuccess: ({ data }) => {
      if (!data) {
        return
      }
      if (data.failed > 0) {
        toast.warning(
          t("channels.refreshAllTokens.resultWithFailures", {
            refreshed: data.refreshed,
            failed: data.failed,
          }),
        )
      } else {
        toast.success(
          t("channels.refreshAllTokens.resultSuccess", {
            refreshed: data.refreshed,
          }),
        )
      }
    },
    onError: ({ error }) => {
      if (error.serverError) {
        toast.error(error.serverError)
      }
    },
  })

  return (
    <button
      className="relative flex w-full cursor-pointer select-none items-center gap-2 rounded-sm px-2 py-1 text-start text-muted-foreground text-xs outline-hidden transition-colors hover:text-foreground focus:bg-accent focus:text-accent-foreground disabled:pointer-events-none disabled:opacity-50 [&>svg]:size-3.5 [&>svg]:shrink-0"
      disabled={isPending}
      onClick={() => execute()}
      title="Renova o acesso do DarkChat aos canais conectados"
      type="button"
    >
      {isPending ? (
        <Loader2Icon aria-hidden className="animate-spin" />
      ) : (
        <RefreshCwIcon aria-hidden />
      )}
      Recarregar permissões
    </button>
  )
}
