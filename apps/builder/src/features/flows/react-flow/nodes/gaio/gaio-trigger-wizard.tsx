"use client"

import { Button } from "@chatbotx.io/ui/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@chatbotx.io/ui/components/ui/dialog"
import { Input } from "@chatbotx.io/ui/components/ui/input"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@chatbotx.io/ui/components/ui/sheet"
import { cn } from "@chatbotx.io/ui/lib/utils"
import {
  CheckIcon,
  ChevronLeftIcon,
  ChevronRightIcon,
  PlusIcon,
  Trash2Icon,
  XIcon,
} from "lucide-react"
import { useRouter } from "next/navigation"
import { useAction } from "next-safe-action/hooks"
import { useEffect, useState } from "react"
import { toast } from "sonner"
import { createIgCommentAction } from "@/features/ig-comments/actions/create-ig-comment.action"
import { updateIgCommentAction } from "@/features/ig-comments/actions/update-ig-comment.action"
import { SelectInstagramPostsDialog } from "@/features/ig-comments/components/select-instagram-posts-dialog"
import { IgCommentPostsStoreProvider } from "@/features/ig-comments/provider/ig-comment-posts-store-context"
import type {
  CreateIgCommentRequest,
  UpdateIgCommentRequest,
} from "@/features/ig-comments/schema/action"
import { useOnlyConnectedInstagramVariant } from "@/features/shared/comment-automation/automation-account-field"
import { AI_MODERATION_DEFAULTS } from "@/features/shared/comment-automation/lib/ai-moderation-defaults"
import type { FlowTrigger } from "../../flow-triggers-context"
import {
  SavedRepliesPicker,
  TriggerTemplatePicker,
} from "./gaio-trigger-presets"

/**
 * DarkChat: the Gaio "Adicionar gatilho" flow, inside the flow editor.
 *
 * 1. "O que inicia essa automação?" — tick what starts it.
 * 2. Comment triggers run a side-panel wizard (keywords → posts → public
 *    reply) and are saved as Instagram comment automations whose private
 *    reply runs this flow — the same `createIgCommentAction` the full form
 *    uses. Story and Direct triggers open their own create page.
 */

type TriggerKind =
  | "feed"
  | "live"
  | "storyReply"
  | "storyMention"
  | "directMessage"

const TRIGGER_OPTIONS: {
  kind: TriggerKind
  label: string
  description: string
}[] = [
  {
    kind: "feed",
    label: "Comentário no Feed ou Reels",
    description:
      "Comentam no seu post ou Reels → a automação chama a pessoa no Direct.",
  },
  {
    kind: "storyReply",
    label: "Resposta nos stories",
    description: "Alguém responde a um story seu.",
  },
  {
    kind: "directMessage",
    label: "Mensagem recebida",
    description: "Alguém manda no Direct uma palavra-chave.",
  },
  {
    kind: "live",
    label: "Comentário em Live",
    description: "Comentam durante uma Live → resposta só no Direct.",
  },
  {
    kind: "storyMention",
    label: "Menção nos stories",
    description: "Alguém marca você num story.",
  },
]

type KeywordMode = "all" | "equal" | "contain"

const KEYWORD_MODES: { value: KeywordMode; label: string }[] = [
  { value: "all", label: "Qualquer palavra-chave" },
  { value: "equal", label: "Palavra ou frase exata" },
  { value: "contain", label: "A mensagem contém a palavra" },
]

type PostMode = "all" | "postIds"

type WizardState = {
  kinds: ("feed" | "live")[]
  step: number
  keywordMode: KeywordMode
  keywords: string[]
  postMode: PostMode
  postIds: string[]
  publicReplies: string[]
  /** DarkChat contingency (`options.fallback`); only with "Qualquer post". */
  contingency: boolean
  /** Set when the wizard edits an existing trigger instead of creating one. */
  editing?: {
    id: string
    /** Kept when "Qualquer post" stays picked (e.g. Reels-only, ads). */
    originalPostType: string
    /** Saved back as-is, with only `fallback` changed. */
    options: Record<string, unknown>
  }
}

/** Post types the wizard shows as "Qualquer post" and keeps on save. */
const ANY_POST_TYPES = new Set(["all", "published", "reels", "ads"])

/** Keyword types the wizard can edit; "mentions" needs the full form. */
export const isTriggerEditableInWizard = (trigger: FlowTrigger) =>
  trigger.keywordType !== "mentions" &&
  (trigger.postType === "postIds" ||
    trigger.postType === "live" ||
    ANY_POST_TYPES.has(trigger.postType))

const wizardFromTrigger = (trigger: FlowTrigger): WizardState => {
  const isLive = trigger.postType === "live"
  const keywordMode: KeywordMode =
    trigger.keywordType === "equal" || trigger.keywordType === "contain"
      ? trigger.keywordType
      : "all"
  return {
    kinds: [isLive ? "live" : "feed"],
    step: 1,
    keywordMode,
    keywords: keywordMode === "all" ? [] : trigger.keywords,
    postMode: trigger.postType === "postIds" ? "postIds" : "all",
    postIds: trigger.postType === "postIds" ? trigger.postIds : [],
    publicReplies:
      trigger.publicReplyTexts.length > 0 ? trigger.publicReplyTexts : [""],
    contingency: trigger.isContingency,
    editing: {
      id: trigger.id,
      originalPostType: trigger.postType,
      options: trigger.options,
    },
  }
}

const newWizard = (kinds: ("feed" | "live")[]): WizardState => ({
  kinds,
  step: 1,
  keywordMode: "contain",
  keywords: [],
  postMode: "all",
  postIds: [],
  publicReplies: [""],
  contingency: false,
})

function postFor(
  isLive: boolean,
  wizard: WizardState,
): CreateIgCommentRequest["post"] {
  if (isLive) {
    return { type: "live", value: [] }
  }
  if (wizard.postMode === "postIds") {
    return { type: "postIds", value: wizard.postIds }
  }
  const original = wizard.editing?.originalPostType
  if (original && ANY_POST_TYPES.has(original)) {
    return {
      type: original as "all" | "published" | "reels" | "ads",
      value: [],
    }
  }
  return { type: "all", value: [] }
}

const publicReplyFor = (
  isLive: boolean,
  wizard: WizardState,
): CreateIgCommentRequest["publicReply"] => {
  const replies = wizard.publicReplies
    .map((value) => value.trim())
    .filter(Boolean)
  // Meta's Live API is private-reply-only.
  return !isLive && replies.length > 0
    ? {
        type: "text",
        value: replies[0] ?? null,
        values: replies.map((value) => ({ value })),
      }
    : { type: "none", value: null, values: [{ value: "" }] }
}

const keywordsFor = (
  wizard: WizardState,
): CreateIgCommentRequest["includeKeywords"] =>
  wizard.keywordMode === "all" || wizard.keywords.length === 0
    ? { type: "all", value: [] }
    : { type: wizard.keywordMode, value: wizard.keywords }

/** Only the fields the wizard owns; everything else stays as saved. */
function buildUpdate(wizard: WizardState): UpdateIgCommentRequest {
  const isLive = wizard.kinds.includes("live")
  const post = postFor(isLive, wizard)
  const saved = (wizard.editing?.options ?? {}) as NonNullable<
    UpdateIgCommentRequest["options"]
  >
  return {
    post,
    includeKeywords: keywordsFor(wizard),
    publicReply: publicReplyFor(isLive, wizard),
    options: {
      ...saved,
      fallback: !isLive && post.type !== "postIds" && wizard.contingency,
    },
  }
}

const STEP_TITLES = [
  "Palavras-chave",
  "Comentário em Posts ou Reels",
  "Resposta automática",
]

function buildRequest(props: {
  wizard: WizardState
  kind: "feed" | "live"
  variant: "instagram" | "instagramFacebook"
  flowId: string
  name: string
}): CreateIgCommentRequest {
  const { wizard, kind, variant, flowId, name } = props
  const isLive = kind === "live"
  return {
    name,
    type: variant,
    // null = every connected account, like Gaio (one account per workspace).
    inboxId: null,
    folderId: undefined,
    post: postFor(isLive, wizard),
    privateReply: { type: "flow", value: flowId },
    publicReply: publicReplyFor(isLive, wizard),
    includeKeywords: keywordsFor(wizard),
    excludeKeywords: [],
    excludeKeywordsType: "contain",
    options: {
      replyToNewContactsOnly: false,
      replyOncePerUserPerPost: false,
      likeUserComment: false,
      replyToUsersWhoCommentedOnOtherPosts: true,
      ignoreCommentReplies: !isLive,
      trackUserTags: false,
      fallback: !isLive && wizard.postMode === "all" && wizard.contingency,
    },
    hideComments: {
      all: false,
      hasPhoneNumber: false,
      hasImage: false,
      hasVideo: false,
      hasLink: false,
      hasKeywords: false,
      hasGif: false,
      hasEmoji: false,
      keywords: [],
      showCommentsAfter: "none",
      aiModeration: AI_MODERATION_DEFAULTS,
    },
    replyAfter: { type: "immediately", value: 0 },
  } as CreateIgCommentRequest
}

const OptionRow = ({
  checked,
  onClick,
  label,
  description,
  round,
}: {
  checked: boolean
  onClick: () => void
  label: string
  description?: string
  round?: boolean
}) => (
  <button
    className={cn(
      "flex w-full items-start gap-3 rounded-lg border px-4 py-3 text-start transition hover:bg-accent",
      checked && "border-primary bg-primary/5",
    )}
    onClick={onClick}
    type="button"
  >
    <span
      className={cn(
        "mt-0.5 flex size-4 shrink-0 items-center justify-center border",
        round ? "rounded-full" : "rounded-[4px]",
        checked && "border-primary bg-primary text-primary-foreground",
      )}
    >
      {checked ? <CheckIcon className="size-3" /> : null}
    </span>
    <span className="flex min-w-0 flex-col">
      <span className="font-medium text-sm">{label}</span>
      {description ? (
        <span className="text-muted-foreground text-xs">{description}</span>
      ) : null}
    </span>
  </button>
)

export function GaioTriggerPicker({
  open,
  onOpenChange,
  workspaceId,
  flowId,
  flowName,
  editTrigger,
  onEditClose,
  onDeleteTrigger,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  workspaceId: string
  flowId: string
  flowName: string
  /** Opens the wizard on this existing trigger (edit mode). */
  editTrigger?: FlowTrigger | null
  onEditClose?: () => void
  /** Asks the card to confirm and delete the trigger being edited. */
  onDeleteTrigger?: (trigger: FlowTrigger) => void
}) {
  const router = useRouter()
  const onlyConnected = useOnlyConnectedInstagramVariant()
  const variant = onlyConnected ?? "instagram"
  const [selected, setSelected] = useState<TriggerKind[]>([])
  const [wizard, setWizard] = useState<WizardState | null>(null)
  const [keywordDraft, setKeywordDraft] = useState("")
  const [postsOpen, setPostsOpen] = useState(false)
  const { executeAsync, isPending: isCreating } = useAction(
    createIgCommentAction.bind(null, workspaceId),
  )
  const [isUpdating, setIsUpdating] = useState(false)
  const isPending = isCreating || isUpdating

  useEffect(() => {
    if (editTrigger) {
      setWizard(wizardFromTrigger(editTrigger))
    } else {
      // Edit target gone (closed or deleted): close the edit panel.
      setWizard((current) => (current?.editing ? null : current))
    }
  }, [editTrigger])

  const closeWizard = () => {
    setWizard(null)
    onEditClose?.()
  }

  const base = `/space/${workspaceId}`
  const toggle = (kind: TriggerKind) =>
    setSelected((current) =>
      current.includes(kind)
        ? current.filter((item) => item !== kind)
        : [...current, kind],
    )

  const closePicker = () => {
    setSelected([])
    onOpenChange(false)
  }

  const confirmPicker = () => {
    // Story / Direct triggers have their own create page; open it.
    for (const kind of selected) {
      if (kind === "storyReply" || kind === "storyMention") {
        window.open(
          `${base}/ig-stories/create?variant=${variant}`,
          "_blank",
          "noopener",
        )
      } else if (kind === "directMessage") {
        window.open(`${base}/automated-responses/create`, "_blank", "noopener")
      }
    }
    const commentKinds = selected.filter(
      (kind): kind is "feed" | "live" => kind === "feed" || kind === "live",
    )
    closePicker()
    if (commentKinds.length > 0) {
      setWizard(newWizard(commentKinds))
    }
  }

  const hasFeed = wizard?.kinds.includes("feed") ?? false
  // Live answers only in the Direct, so posts and public reply are feed-only.
  const steps = hasFeed ? 3 : 1

  const patch = (next: Partial<WizardState>) =>
    setWizard((current) => (current ? { ...current, ...next } : current))

  const addKeyword = () => {
    const words = keywordDraft
      .split(",")
      .map((word) => word.trim())
      .filter(Boolean)
    if (!wizard || words.length === 0) {
      return
    }
    patch({ keywords: [...new Set([...wizard.keywords, ...words])] })
    setKeywordDraft("")
  }

  const save = async (override?: Partial<WizardState>) => {
    if (!wizard) {
      return
    }
    const final = { ...wizard, ...override }
    if (final.editing) {
      setIsUpdating(true)
      try {
        const result = await updateIgCommentAction.bind(
          null,
          workspaceId,
          final.editing.id,
        )(buildUpdate(final))
        if (result?.serverError || result?.validationErrors) {
          toast.error(
            result.serverError ??
              "Não foi possível salvar o gatilho. Revise os campos.",
          )
          return
        }
      } finally {
        setIsUpdating(false)
      }
      toast.success("Gatilho atualizado")
      closeWizard()
      router.refresh()
      return
    }
    for (const kind of final.kinds) {
      const label = kind === "live" ? "Live" : "Feed/Reels"
      const result = await executeAsync(
        buildRequest({
          wizard: final,
          kind,
          variant,
          flowId,
          name: `Gatilho ${label}: ${flowName}`.slice(0, 255),
        }),
      )
      if (!result?.data) {
        toast.error(
          result?.serverError ??
            "Não foi possível salvar o gatilho. Revise os campos.",
        )
        return
      }
    }
    toast.success(
      final.kinds.length > 1 ? "Gatilhos adicionados" : "Gatilho adicionado",
    )
    closeWizard()
    router.refresh()
  }

  const canContinueKeywords =
    wizard?.keywordMode === "all" || (wizard?.keywords.length ?? 0) > 0
  const canContinuePosts =
    wizard?.postMode === "all" || (wizard?.postIds.length ?? 0) > 0
  const isLastStep = wizard ? wizard.step >= steps : false
  const stepReady = [canContinueKeywords, canContinuePosts, true]
  const canGoOn = wizard ? (stepReady[wizard.step - 1] ?? true) : false

  return (
    <>
      <Dialog
        onOpenChange={(next) => (next ? onOpenChange(true) : closePicker())}
        open={open}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>O que inicia essa automação?</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col gap-2">
            {TRIGGER_OPTIONS.map((option) => (
              <OptionRow
                checked={selected.includes(option.kind)}
                description={option.description}
                key={option.kind}
                label={option.label}
                onClick={() => toggle(option.kind)}
              />
            ))}
          </div>
          <Button
            className="w-full"
            disabled={selected.length === 0}
            onClick={confirmPicker}
          >
            Adicionar gatilho ({selected.length})
          </Button>
        </DialogContent>
      </Dialog>

      <Sheet
        onOpenChange={(next) => (next ? null : closeWizard())}
        open={wizard !== null}
      >
        <SheetContent
          className="flex w-full flex-col gap-0 sm:max-w-sm"
          side="left"
        >
          {wizard ? (
            <>
              <SheetHeader className="border-b">
                <SheetTitle>
                  {wizard.editing ? "Editar gatilho · " : ""}
                  {STEP_TITLES[wizard.step - 1]}
                </SheetTitle>
              </SheetHeader>

              <div className="flex flex-1 flex-col gap-4 overflow-y-auto p-4">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground text-xs">
                    Etapa {wizard.step} de {steps}
                  </span>
                  {wizard.step === 3 ? (
                    <Button
                      disabled={isPending}
                      onClick={() => save({ publicReplies: [] })}
                      size="sm"
                      variant="secondary"
                    >
                      Pular
                    </Button>
                  ) : null}
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-muted">
                  <div
                    className="h-full rounded-full bg-primary transition-all"
                    style={{ width: `${(wizard.step / steps) * 100}%` }}
                  />
                </div>

                {wizard.step === 1 ? (
                  <>
                    {wizard.editing ? (
                      <a
                        className="text-muted-foreground text-xs underline-offset-2 hover:text-foreground hover:underline"
                        href={`${base}/ig-comments/${wizard.editing.id}`}
                        rel="noreferrer"
                        target="_blank"
                      >
                        Configurações avançadas (horários, ocultar comentários,
                        atraso…)
                      </a>
                    ) : (
                      <TriggerTemplatePicker
                        onApply={(template) => patch(template)}
                        workspaceId={workspaceId}
                      />
                    )}
                    <div>
                      <p className="font-semibold">
                        Quais palavras ou frases ativam a automação?
                      </p>
                      <p className="text-muted-foreground text-sm">
                        As palavras-chave valem para todos os gatilhos desta
                        automação.
                      </p>
                    </div>
                    <div className="flex flex-col gap-2">
                      {KEYWORD_MODES.map((mode) => (
                        <OptionRow
                          checked={wizard.keywordMode === mode.value}
                          key={mode.value}
                          label={mode.label}
                          onClick={() => patch({ keywordMode: mode.value })}
                          round
                        />
                      ))}
                    </div>
                    {wizard.keywordMode === "all" ? null : (
                      <div className="flex flex-col gap-2 border-t pt-4">
                        <p className="font-medium text-sm">
                          Adicionar palavras-chave
                        </p>
                        <div className="flex gap-2">
                          <Input
                            onChange={(event) =>
                              setKeywordDraft(event.target.value)
                            }
                            onKeyDown={(event) => {
                              if (event.key === "Enter") {
                                event.preventDefault()
                                addKeyword()
                              }
                            }}
                            placeholder="Adicionar texto"
                            value={keywordDraft}
                          />
                          <Button
                            disabled={!keywordDraft.trim()}
                            onClick={addKeyword}
                            size="icon"
                          >
                            <CheckIcon />
                          </Button>
                        </div>
                        <div className="flex flex-wrap gap-2">
                          {wizard.keywords.map((word) => (
                            <span
                              className="inline-flex items-center gap-1 rounded-full border px-3 py-1 text-sm"
                              key={word}
                            >
                              {word}
                              <button
                                aria-label={`Remover ${word}`}
                                className="text-muted-foreground hover:text-foreground"
                                onClick={() =>
                                  patch({
                                    keywords: wizard.keywords.filter(
                                      (item) => item !== word,
                                    ),
                                  })
                                }
                                type="button"
                              >
                                <XIcon className="size-3.5" />
                              </button>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                  </>
                ) : null}

                {wizard.step === 2 ? (
                  <>
                    <p className="font-semibold">
                      Em quais Posts ou Reels a automação deve funcionar?
                    </p>
                    <div className="flex flex-col gap-2">
                      <OptionRow
                        checked={wizard.postMode === "postIds"}
                        description={
                          wizard.postIds.length > 0
                            ? `${wizard.postIds.length} selecionado(s)`
                            : undefined
                        }
                        label="Post específico"
                        onClick={() => {
                          patch({ postMode: "postIds" })
                          setPostsOpen(true)
                        }}
                        round
                      />
                      <OptionRow
                        checked={wizard.postMode === "all"}
                        label="Qualquer post"
                        onClick={() => patch({ postMode: "all" })}
                        round
                      />
                    </div>
                    {wizard.postMode === "all" ? (
                      <OptionRow
                        checked={wizard.contingency}
                        description="Fica calada nos posts que já têm uma automação de post específico ativa. Se ela for pausada ou excluída, a contingência volta a responder no post."
                        label="Usar como contingência"
                        onClick={() =>
                          patch({ contingency: !wizard.contingency })
                        }
                      />
                    ) : null}
                    {wizard.postMode === "postIds" ? (
                      <IgCommentPostsStoreProvider
                        variant={variant}
                        workspaceId={workspaceId}
                      >
                        <Button
                          onClick={() => setPostsOpen(true)}
                          variant="secondary"
                        >
                          Escolher posts
                        </Button>
                        <SelectInstagramPostsDialog
                          onChange={(ids) => patch({ postIds: ids })}
                          onOpenChange={setPostsOpen}
                          open={postsOpen}
                          value={wizard.postIds}
                        />
                      </IgCommentPostsStoreProvider>
                    ) : null}
                  </>
                ) : null}

                {wizard.step === 3 ? (
                  <>
                    <div>
                      <p className="font-semibold">
                        Responda quem comentar no seu feed
                      </p>
                      <p className="text-muted-foreground text-sm">
                        Resposta pública embaixo do comentário. Deixe em branco
                        (ou clique em Pular) para não responder.
                      </p>
                    </div>
                    <SavedRepliesPicker
                      onChange={(replies) => patch({ publicReplies: replies })}
                      replies={wizard.publicReplies}
                      workspaceId={workspaceId}
                    />
                    <div className="flex flex-col gap-2">
                      {wizard.publicReplies.map((reply, index) => (
                        // biome-ignore lint/suspicious/noArrayIndexKey: controlled inputs; replies have no id and may repeat
                        <div className="flex gap-2" key={`reply-${index}`}>
                          <Input
                            onChange={(event) =>
                              patch({
                                publicReplies: wizard.publicReplies.map(
                                  (item, itemIndex) =>
                                    itemIndex === index
                                      ? event.target.value
                                      : item,
                                ),
                              })
                            }
                            placeholder="Ex.: Te chamei no Direct! 📩"
                            value={reply}
                          />
                          {wizard.publicReplies.length > 1 ? (
                            <Button
                              aria-label="Remover resposta"
                              onClick={() =>
                                patch({
                                  publicReplies: wizard.publicReplies.filter(
                                    (_, itemIndex) => itemIndex !== index,
                                  ),
                                })
                              }
                              size="icon"
                              variant="ghost"
                            >
                              <XIcon />
                            </Button>
                          ) : null}
                        </div>
                      ))}
                      {wizard.publicReplies.length < 10 ? (
                        <button
                          className="flex items-center justify-center gap-1 py-2 text-muted-foreground text-sm transition hover:text-foreground"
                          onClick={() =>
                            patch({
                              publicReplies: [...wizard.publicReplies, ""],
                            })
                          }
                          type="button"
                        >
                          <PlusIcon className="size-4" />
                          Criar nova resposta
                        </button>
                      ) : null}
                    </div>
                  </>
                ) : null}
              </div>

              <div className="flex items-center justify-between border-t p-4">
                <div className="flex items-center gap-2">
                  <Button
                    aria-label="Voltar"
                    disabled={wizard.step === 1}
                    onClick={() => patch({ step: wizard.step - 1 })}
                    size="icon"
                    variant="secondary"
                  >
                    <ChevronLeftIcon />
                  </Button>
                  {wizard.editing && editTrigger && onDeleteTrigger ? (
                    <Button
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive"
                      disabled={isPending}
                      onClick={() => onDeleteTrigger(editTrigger)}
                      variant="ghost"
                    >
                      <Trash2Icon />
                      Excluir gatilho
                    </Button>
                  ) : null}
                </div>
                {isLastStep ? (
                  <Button
                    disabled={!canGoOn || isPending}
                    onClick={() => save()}
                  >
                    {isPending ? "Salvando…" : "Salvar"}
                    <CheckIcon />
                  </Button>
                ) : (
                  <Button
                    disabled={!canGoOn}
                    onClick={() => patch({ step: wizard.step + 1 })}
                  >
                    Continuar
                    <ChevronRightIcon />
                  </Button>
                )}
              </div>
            </>
          ) : null}
        </SheetContent>
      </Sheet>
    </>
  )
}
