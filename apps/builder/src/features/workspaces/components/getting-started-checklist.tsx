import { Progress } from "@chatbotx.io/ui/components/ui/progress"
import { cn } from "@chatbotx.io/ui/lib/utils"
import { ArrowRightIcon, CheckIcon, RocketIcon } from "lucide-react"
import Link from "next/link"

export type GettingStartedState = {
  instagramConnected: boolean
  hasFlow: boolean
  hasActiveFlow: boolean
}

type Step = {
  title: string
  description: string
  href: string
  cta: string
  /** `null` = informational step, never checked off. */
  done: boolean | null
}

/** Whether the checklist still has something to do (the informational step does not count). */
export function hasPendingGettingStartedSteps(
  state: GettingStartedState,
): boolean {
  return !(state.instagramConnected && state.hasFlow && state.hasActiveFlow)
}

/**
 * DarkChat: compact "Primeiros passos" card shown on top of the workspace
 * dashboard until Instagram is connected and an automation is published and
 * active. Pure presentation — the caller computes `state` server-side.
 */
export function GettingStartedChecklist({
  workspaceId,
  state,
}: {
  workspaceId: string
  state: GettingStartedState
}) {
  const flowsHref = `/space/${workspaceId}/flows`
  const steps: Step[] = [
    {
      title: "Conectar Instagram",
      description:
        "Ligue a conta do Instagram que vai responder DMs e comentários.",
      href: `/channels/create?workspaceId=${workspaceId}&channel=instagram`,
      cta: "Conectar",
      done: state.instagramConnected,
    },
    {
      title: "Criar primeira automação",
      description:
        "Monte um fluxo com a mensagem que o seu seguidor vai receber.",
      href: flowsHref,
      cta: "Criar",
      done: state.hasFlow,
    },
    {
      title: "Ativar uma automação",
      description: "Publique o fluxo e deixe-o ativo para começar a responder.",
      href: flowsHref,
      cta: "Ativar",
      done: state.hasActiveFlow,
    },
    {
      title: "Testar comentando no seu post",
      description:
        "Com outra conta, comente a palavra-chave em um post e confira a DM.",
      href: flowsHref,
      cta: "Ver automações",
      done: null,
    },
  ]
  const checkable = steps.filter((step) => step.done !== null)
  const doneCount = checkable.filter((step) => step.done).length
  // The first unfinished step gets the primary emphasis.
  const nextIndex = steps.findIndex((step) => step.done === false)

  return (
    <section
      aria-labelledby="getting-started-title"
      className="rounded-xl border bg-card p-4 shadow-xs md:p-5"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
            <RocketIcon aria-hidden className="size-4" />
          </span>
          <div>
            <h2
              className="font-semibold text-sm leading-tight"
              id="getting-started-title"
            >
              Primeiros passos
            </h2>
            <p className="text-muted-foreground text-xs">
              {doneCount} de {checkable.length} concluídos — deixe sua primeira
              automação no ar.
            </p>
          </div>
        </div>
        <Progress
          aria-label="Progresso dos primeiros passos"
          className="h-1.5 w-full sm:w-40"
          value={(doneCount / checkable.length) * 100}
        />
      </div>

      <ol className="mt-4 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {steps.map((step, index) => {
          const isNext = index === nextIndex
          return (
            <li
              className={cn(
                "flex flex-col gap-2 rounded-lg border p-3",
                step.done && "bg-muted/40",
                isNext && "border-primary/50 bg-primary/[0.04]",
              )}
              key={step.title}
            >
              <div className="flex items-start gap-2">
                <span
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border font-medium text-[11px] tabular-nums",
                    step.done
                      ? "border-primary bg-primary text-primary-foreground"
                      : "text-muted-foreground",
                  )}
                >
                  {step.done ? (
                    <CheckIcon aria-label="Concluído" className="size-3" />
                  ) : (
                    index + 1
                  )}
                </span>
                <div className="min-w-0">
                  <p
                    className={cn(
                      "font-medium text-sm leading-tight",
                      step.done && "text-muted-foreground line-through",
                    )}
                  >
                    {step.title}
                  </p>
                  <p className="mt-0.5 text-muted-foreground text-xs">
                    {step.description}
                  </p>
                </div>
              </div>
              {step.done ? null : (
                <Link
                  className={cn(
                    "mt-auto inline-flex items-center gap-1 self-start rounded-md px-2 py-1 font-medium text-xs transition-colors",
                    isNext
                      ? "bg-primary text-primary-foreground hover:bg-primary/90"
                      : "text-primary hover:bg-primary/10",
                  )}
                  href={step.href}
                >
                  {step.cta}
                  <ArrowRightIcon aria-hidden className="size-3.5" />
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
