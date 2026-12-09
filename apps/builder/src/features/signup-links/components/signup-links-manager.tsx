"use client"

import type { SignupLink } from "@chatbotx.io/business"
import { Badge } from "@chatbotx.io/ui/components/ui/badge"
import { Button } from "@chatbotx.io/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from "@chatbotx.io/ui/components/ui/card"
import { Input } from "@chatbotx.io/ui/components/ui/input"
import { Label } from "@chatbotx.io/ui/components/ui/label"
import { CopyIcon, Loader2Icon, Trash2Icon } from "lucide-react"
import { useRouter } from "next/navigation"
import { type FormEvent, useEffect, useState } from "react"
import { toast } from "sonner"
import {
  createSignupLinkAction,
  revokeSignupLinkAction,
} from "../actions/manage-signup-links.action"

const linkUrl = (origin: string, code: string) =>
  `${origin}/auth/cadastro/${encodeURIComponent(code)}`

const copy = async (text: string) => {
  try {
    await navigator.clipboard.writeText(text)
    toast.success("Link copiado!")
  } catch {
    toast.error("Não consegui copiar; selecione o link e copie à mão.")
  }
}

const statusOf = (link: SignupLink) => {
  if (new Date(link.expiresAt) < new Date()) {
    return { label: "Expirado", variant: "secondary" as const }
  }
  if (link.uses >= link.maxUses) {
    return { label: "Usado", variant: "secondary" as const }
  }
  return { label: "Ativo", variant: "default" as const }
}

export function SignupLinksManager({ links }: { links: SignupLink[] }) {
  const router = useRouter()
  const [origin, setOrigin] = useState("")
  const [label, setLabel] = useState("")
  const [maxUses, setMaxUses] = useState("1")
  const [validDays, setValidDays] = useState("7")
  const [creating, setCreating] = useState(false)
  const [lastUrl, setLastUrl] = useState<string | null>(null)

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const onCreate = async (event: FormEvent) => {
    event.preventDefault()
    setCreating(true)
    const result = await createSignupLinkAction({
      label,
      maxUses: Number(maxUses),
      validDays: Number(validDays),
    })
    setCreating(false)
    if (!result?.data) {
      toast.error(
        result?.serverError ?? "Confira os campos (usos 1–1000, dias 1–365).",
      )
      return
    }
    const url = linkUrl(window.location.origin, result.data.code)
    setLastUrl(url)
    setLabel("")
    await copy(url)
    router.refresh()
  }

  const onRevoke = async (id: string) => {
    const result = await revokeSignupLinkAction({ id })
    if (result?.data) {
      toast.success("Link revogado.")
      router.refresh()
    } else {
      toast.error(result?.serverError ?? "Não foi possível revogar.")
    }
  }

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Gerar novo link</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid gap-4 sm:grid-cols-[2fr_1fr_1fr_auto] sm:items-end"
            onSubmit={onCreate}
          >
            <div className="grid gap-2">
              <Label htmlFor="sl-label">Para quem (opcional)</Label>
              <Input
                id="sl-label"
                maxLength={120}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Ex.: Maria – equipe de suporte"
                value={label}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sl-uses">Nº de contas</Label>
              <Input
                id="sl-uses"
                max={1000}
                min={1}
                onChange={(e) => setMaxUses(e.target.value)}
                type="number"
                value={maxUses}
              />
            </div>
            <div className="grid gap-2">
              <Label htmlFor="sl-days">Vale por (dias)</Label>
              <Input
                id="sl-days"
                max={365}
                min={1}
                onChange={(e) => setValidDays(e.target.value)}
                type="number"
                value={validDays}
              />
            </div>
            <Button disabled={creating} type="submit">
              {creating && <Loader2Icon className="animate-spin" />}
              Gerar link
            </Button>
          </form>
          {lastUrl ? (
            <div className="mt-4 flex items-center gap-2 rounded-md border bg-muted p-2">
              <code className="flex-1 truncate text-sm">{lastUrl}</code>
              <Button onClick={() => copy(lastUrl)} size="sm" variant="outline">
                <CopyIcon /> Copiar
              </Button>
            </div>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Links gerados</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-2">
          {links.length === 0 ? (
            <p className="text-muted-foreground text-sm">
              Nenhum link ainda. Gere o primeiro acima.
            </p>
          ) : (
            links.map((link) => {
              const status = statusOf(link)
              const url = origin ? linkUrl(origin, link.code) : ""
              return (
                <div
                  className="flex flex-wrap items-center gap-3 rounded-md border p-3"
                  key={link.id}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate font-medium">
                        {link.label || "Sem nome"}
                      </span>
                      <Badge variant={status.variant}>{status.label}</Badge>
                    </div>
                    <div className="text-muted-foreground text-xs">
                      {link.uses}/{link.maxUses} contas · expira em{" "}
                      {new Date(link.expiresAt).toLocaleString("pt-BR")}
                    </div>
                  </div>
                  <Button
                    disabled={!url}
                    onClick={() => copy(url)}
                    size="sm"
                    variant="outline"
                  >
                    <CopyIcon /> Copiar
                  </Button>
                  <Button
                    onClick={() => onRevoke(link.id)}
                    size="sm"
                    variant="ghost"
                  >
                    <Trash2Icon /> Revogar
                  </Button>
                </div>
              )
            })
          )}
        </CardContent>
      </Card>
    </div>
  )
}
