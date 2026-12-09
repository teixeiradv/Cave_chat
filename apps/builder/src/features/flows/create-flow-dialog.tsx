"use client"

import { rootFolderId } from "@chatbotx.io/database/partials"
import { InputField } from "@chatbotx.io/ui/components/form/input-field"
import { Button } from "@chatbotx.io/ui/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@chatbotx.io/ui/components/ui/dialog"
import { Form } from "@chatbotx.io/ui/components/ui/form"
import { zodResolver } from "@hookform/resolvers/zod"
import { useHookFormAction } from "@next-safe-action/adapter-react-hook-form/hooks"
import {
  ArrowLeftIcon,
  ChevronRightIcon,
  LayoutTemplateIcon,
  Loader2Icon,
  PencilLineIcon,
  PlusIcon,
} from "lucide-react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { useTranslations } from "next-intl"
import { type ReactElement, useEffect, useState } from "react"
import { toast } from "sonner"
import { useInvalidateFlows } from "@/features/flows/provider/flow-hook"
import { createFlowAction } from "./actions/create-flow-action"
import { createFlowSchema } from "./schema/action"

type CreateStep = "choose" | "blank"

const CHOICE_CLASS_NAME =
  "flex items-center gap-3 rounded-lg border p-4 text-start transition-colors hover:border-primary/60 hover:bg-accent/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"

/**
 * "Nova automação": first a choice between starting blank (the name-only
 * form, then straight into the editor) and starting from a template (the
 * workspace template store).
 */
export function CreateFlowDialog({
  workspaceId,
  folderId,
  trigger,
}: {
  workspaceId: string
  folderId: string | null
  /** Custom trigger element, e.g. the empty state's CTA. */
  trigger?: ReactElement
}) {
  const t = useTranslations()
  const router = useRouter()
  const pathname = usePathname()
  const invalidateFlows = useInvalidateFlows()

  const [open, setOpen] = useState(false)
  const [step, setStep] = useState<CreateStep>("choose")

  const { form, handleSubmitWithAction, resetFormAndAction } =
    useHookFormAction(
      createFlowAction.bind(null, workspaceId),
      zodResolver(createFlowSchema),
      {
        actionProps: {
          onSuccess: ({ data: newFlow }) => {
            toast.success(
              t("messages.createdSuccess", {
                feature: t("fields.flow.label"),
              }),
            )

            setOpen(false)
            setStep("choose")
            resetFormAndAction()
            invalidateFlows()

            router.push(`${pathname}/${newFlow.id}`)
          },
          onError: ({ error }) => {
            if (error.serverError) {
              toast.error(error.serverError)
            }
          },
        },
        formProps: {
          mode: "onChange",
          defaultValues: {
            name: "",
            folderId: null,
          },
        },
        errorMapProps: {},
      },
    )

  const { setValue } = form

  useEffect(() => {
    if (folderId && folderId !== rootFolderId) {
      setValue("folderId", folderId)
    }
  }, [folderId, setValue])

  const onOpenChange = (value: boolean) => {
    setOpen(value)
    if (!value) {
      setStep("choose")
    }
  }

  return (
    <Dialog onOpenChange={onOpenChange} open={open}>
      <DialogTrigger
        render={
          trigger ?? (
            <Button size="sm">
              <PlusIcon />
              Nova automação
            </Button>
          )
        }
      />
      <DialogContent className="max-h-screen max-w-md overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Nova automação</DialogTitle>
          <DialogDescription>
            {step === "choose"
              ? "Como você quer começar?"
              : "Dê um nome para encontrar a automação depois."}
          </DialogDescription>
        </DialogHeader>
        {step === "choose" ? (
          <div className="flex flex-col gap-2">
            <button
              className={CHOICE_CLASS_NAME}
              onClick={() => setStep("blank")}
              type="button"
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <PencilLineIcon className="size-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">Começar do zero</span>
                <span className="text-muted-foreground text-sm">
                  Monte o fluxo do seu jeito no editor.
                </span>
              </span>
              <ChevronRightIcon className="size-4 text-muted-foreground" />
            </button>
            <Link
              className={CHOICE_CLASS_NAME}
              href={`/space/${workspaceId}/templates`}
              onClick={() => onOpenChange(false)}
            >
              <span className="flex size-10 shrink-0 items-center justify-center rounded-md bg-primary/10 text-primary">
                <LayoutTemplateIcon className="size-5" />
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="font-medium">Usar um template</span>
                <span className="text-muted-foreground text-sm">
                  Parta de uma automação pronta e ajuste os textos.
                </span>
              </span>
              <ChevronRightIcon className="size-4 text-muted-foreground" />
            </Link>
          </div>
        ) : (
          <Form {...form}>
            <form className="space-y-6" onSubmit={handleSubmitWithAction}>
              <InputField
                autoFocus
                label={t("fields.name.label")}
                name="name"
                placeholder="Ex.: Comentou EBOOK, envia o link"
                required
              />

              <DialogFooter>
                <Button
                  className="sm:me-auto"
                  onClick={() => setStep("choose")}
                  type="button"
                  variant="ghost"
                >
                  <ArrowLeftIcon />
                  Voltar
                </Button>
                <DialogClose
                  render={
                    <Button type="button" variant="ghost">
                      {t("actions.cancel")}
                    </Button>
                  }
                />
                <Button
                  disabled={
                    !form.formState.isValid || form.formState.isSubmitting
                  }
                  type="submit"
                >
                  {form.formState.isSubmitting && (
                    <Loader2Icon className="animate-spin" />
                  )}
                  Criar e abrir editor
                </Button>
              </DialogFooter>
            </form>
          </Form>
        )}
      </DialogContent>
    </Dialog>
  )
}
