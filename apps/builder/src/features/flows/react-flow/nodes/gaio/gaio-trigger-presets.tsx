"use client"

import { resolveReplyTexts } from "@chatbotx.io/database/partials"
import { Button } from "@chatbotx.io/ui/components/ui/button"
import { cn } from "@chatbotx.io/ui/lib/utils"
import { useQuery } from "@tanstack/react-query"
import { BookmarkIcon, CheckIcon, LayersIcon } from "lucide-react"
import { useAction } from "next-safe-action/hooks"
import { useState } from "react"
import { toast } from "sonner"
import type { IgCommentResource } from "@/features/ig-comments/schema/resource"
import { createSavedReplyAction } from "@/features/saved-replies/actions/create-saved-reply.action"
import { useSavedReplies } from "@/features/saved-replies/provider/saved-reply-hook"
import { orpc } from "@/lib/orpc/query"

/**
 * DarkChat presets for the Gaio trigger wizard, with no new table:
 * - trigger templates = the workspace's existing comment automations (copy
 *   their keywords, posts and public replies);
 * - reply presets = the workspace's Saved replies (the inbox's canned
 *   answers), which the typed replies can also be saved to.
 */

export type TriggerTemplate = {
  keywordMode: "all" | "equal" | "contain"
  keywords: string[]
  postMode: "all" | "postIds"
  postIds: string[]
  publicReplies: string[]
  contingency: boolean
}

export function toTriggerTemplate(
  automation: Pick<
    IgCommentResource,
    "includeKeywords" | "post" | "publicReply" | "options"
  >,
): TriggerTemplate {
  const { includeKeywords, post, publicReply, options } = automation
  const keywordMode =
    includeKeywords.type === "equal" || includeKeywords.type === "contain"
      ? includeKeywords.type
      : "all"
  const replies =
    publicReply.type === "text" ? resolveReplyTexts(publicReply) : []
  return {
    keywordMode,
    keywords: keywordMode === "all" ? [] : includeKeywords.value,
    postMode: post.type === "postIds" ? "postIds" : "all",
    postIds: post.type === "postIds" ? post.value : [],
    publicReplies: replies.length > 0 ? replies : [""],
    contingency: post.type !== "postIds" && options.fallback === true,
  }
}

export function TriggerTemplatePicker({
  workspaceId,
  onApply,
}: {
  workspaceId: string
  onApply: (template: TriggerTemplate) => void
}) {
  const { data: automations = [], isLoading } = useQuery(
    orpc.igCommentsAPI.listIgCommentsAPI.queryOptions({
      input: { workspaceId, page: 1, perPage: 50 },
      select: (response) =>
        response.data.filter((item) => item.post.type !== "live"),
    }),
  )
  const [appliedId, setAppliedId] = useState("")

  if (!isLoading && automations.length === 0) {
    return null
  }

  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-dashed p-3">
      <span className="flex items-center gap-1.5 font-medium text-sm">
        <LayersIcon className="size-4 text-muted-foreground" />
        Usar um gatilho existente como modelo
      </span>
      <select
        className="h-9 rounded-md border bg-background px-2 text-sm"
        disabled={isLoading}
        onChange={(event) => {
          const picked = automations.find(
            (item) => item.id === event.target.value,
          )
          setAppliedId(event.target.value)
          if (picked) {
            onApply(toTriggerTemplate(picked))
            toast.success(`Modelo aplicado: ${picked.name}`)
          }
        }}
        value={appliedId}
      >
        <option value="">
          {isLoading ? "Carregando…" : "Começar do zero"}
        </option>
        {automations.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </select>
      <span className="text-muted-foreground text-xs">
        Copia as palavras-chave, os posts e as respostas. Você ainda pode mudar
        tudo.
      </span>
    </div>
  )
}

export function SavedRepliesPicker({
  workspaceId,
  replies,
  onChange,
}: {
  workspaceId: string
  replies: string[]
  onChange: (replies: string[]) => void
}) {
  const [open, setOpen] = useState(false)
  const { data: saved = [], refetch } = useSavedReplies(workspaceId)
  const { executeAsync, isPending } = useAction(
    createSavedReplyAction.bind(null, workspaceId),
  )
  const filled = replies.map((reply) => reply.trim()).filter(Boolean)
  const textReplies = saved.filter((item) => item.text?.trim())

  const toggle = (text: string) => {
    if (filled.includes(text)) {
      const next = filled.filter((item) => item !== text)
      onChange(next.length > 0 ? next : [""])
      return
    }
    onChange([...filled, text].slice(0, 10))
  }

  const saveAll = async () => {
    const existing = new Set(textReplies.map((item) => item.text?.trim()))
    const toSave = filled.filter((text) => !existing.has(text))
    if (toSave.length === 0) {
      toast.info("Essas respostas já estão salvas.")
      return
    }
    for (const text of toSave) {
      const result = await executeAsync({
        shortcut: text.slice(0, 40),
        text,
      })
      if (!result?.data) {
        toast.error(
          result?.serverError ?? "Não foi possível salvar uma das respostas.",
        )
        return
      }
    }
    await refetch()
    toast.success(
      toSave.length === 1
        ? "Resposta salva nas Respostas salvas"
        : `${toSave.length} respostas salvas nas Respostas salvas`,
    )
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-dashed p-3">
      <div className="flex items-center justify-between gap-2">
        <span className="flex items-center gap-1.5 font-medium text-sm">
          <BookmarkIcon className="size-4 text-muted-foreground" />
          Respostas salvas
        </span>
        <div className="flex gap-1">
          <Button
            disabled={textReplies.length === 0}
            onClick={() => setOpen((value) => !value)}
            size="sm"
            variant="secondary"
          >
            {open ? "Fechar" : `Usar (${textReplies.length})`}
          </Button>
          <Button
            disabled={filled.length === 0 || isPending}
            onClick={saveAll}
            size="sm"
            variant="ghost"
          >
            {isPending ? "Salvando…" : "Salvar estas"}
          </Button>
        </div>
      </div>
      {open ? (
        <div className="flex max-h-56 flex-col gap-1.5 overflow-y-auto">
          {textReplies.map((item) => {
            const text = item.text?.trim() ?? ""
            const checked = filled.includes(text)
            return (
              <button
                className={cn(
                  "flex items-start gap-2 rounded-md border px-3 py-2 text-start text-sm transition hover:bg-accent",
                  checked && "border-primary bg-primary/5",
                )}
                key={item.id}
                onClick={() => toggle(text)}
                type="button"
              >
                <span
                  className={cn(
                    "mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border",
                    checked &&
                      "border-primary bg-primary text-primary-foreground",
                  )}
                >
                  {checked ? <CheckIcon className="size-3" /> : null}
                </span>
                <span className="flex min-w-0 flex-col">
                  <span className="truncate text-muted-foreground text-xs">
                    {item.shortcut}
                  </span>
                  <span className="line-clamp-2">{text}</span>
                </span>
              </button>
            )
          })}
        </div>
      ) : null}
    </div>
  )
}
