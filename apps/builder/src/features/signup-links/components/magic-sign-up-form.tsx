"use client"

import { Button } from "@chatbotx.io/ui/components/ui/button"
import {
  Card,
  CardContent,
  CardHeader,
} from "@chatbotx.io/ui/components/ui/card"
import { Input } from "@chatbotx.io/ui/components/ui/input"
import { Label } from "@chatbotx.io/ui/components/ui/label"
import { Loader2Icon } from "lucide-react"
import Link from "next/link"
import { type FormEvent, useState } from "react"
import { toast } from "sonner"
import { AuthHeader } from "@/features/auth/components/shared"
import { useTenantSettings } from "@/features/tenant"
import { signUpWithLinkAction } from "../actions/sign-up-with-link.action"

export function MagicSignUpForm({ code }: { code: string }) {
  const { name: brandName } = useTenantSettings()
  const [submitting, setSubmitting] = useState(false)
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    passwordConfirmation: "",
  })

  const set =
    (key: keyof typeof form) => (event: { target: { value: string } }) =>
      setForm((prev) => ({ ...prev, [key]: event.target.value }))

  const passwordsMatch = form.password === form.passwordConfirmation
  const canSubmit =
    form.name.trim() &&
    form.email.trim() &&
    form.password.length >= 8 &&
    passwordsMatch &&
    !submitting

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!canSubmit) {
      return
    }
    setSubmitting(true)
    const result = await signUpWithLinkAction({
      code,
      name: form.name,
      email: form.email,
      password: form.password,
    })
    if (result?.data) {
      toast.success("Conta criada com sucesso!")
      // Full navigation so the fresh session cookie is picked up everywhere.
      window.location.href = result.data.signedIn ? "/" : "/auth/sign-in"
      return
    }
    setSubmitting(false)
    toast.error(
      result?.serverError ??
        "Confira os dados: nome, e-mail válido e senha com 8+ caracteres.",
    )
  }

  return (
    <Card>
      <CardHeader className="text-center">
        <AuthHeader title={`Crie sua conta no ${brandName}`} />
      </CardHeader>
      <CardContent>
        <form className="flex flex-col gap-4" onSubmit={onSubmit}>
          <div className="grid gap-2">
            <Label htmlFor="ml-name">Nome</Label>
            <Input
              autoComplete="name"
              id="ml-name"
              onChange={set("name")}
              required
              value={form.name}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ml-email">E-mail</Label>
            <Input
              autoComplete="email"
              id="ml-email"
              onChange={set("email")}
              required
              type="email"
              value={form.email}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ml-password">Senha (mínimo 8 caracteres)</Label>
            <Input
              autoComplete="new-password"
              id="ml-password"
              minLength={8}
              onChange={set("password")}
              placeholder="********"
              required
              type="password"
              value={form.password}
            />
          </div>
          <div className="grid gap-2">
            <Label htmlFor="ml-password2">Confirme a senha</Label>
            <Input
              autoComplete="new-password"
              id="ml-password2"
              onChange={set("passwordConfirmation")}
              placeholder="********"
              required
              type="password"
              value={form.passwordConfirmation}
            />
            {form.passwordConfirmation && !passwordsMatch ? (
              <p className="text-destructive text-sm">
                As senhas não conferem.
              </p>
            ) : null}
          </div>
          <Button className="w-full" disabled={!canSubmit} type="submit">
            {submitting && <Loader2Icon className="animate-spin" />}
            Criar conta e entrar
          </Button>
          <div className="text-center font-medium text-foreground/60 text-sm">
            Já tem conta?{" "}
            <Link className="text-foreground underline" href="/auth/sign-in">
              Entrar
            </Link>
          </div>
        </form>
      </CardContent>
    </Card>
  )
}
