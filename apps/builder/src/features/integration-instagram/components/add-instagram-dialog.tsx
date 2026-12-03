"use client"

import { Button, buttonVariants } from "@chatbotx.io/ui/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@chatbotx.io/ui/components/ui/dialog"
import { PlusCircleIcon } from "lucide-react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import type { ReactNode } from "react"
import { AddChannelButton } from "@/features/inboxes/components/add-channel-button"
import type { InstagramLogins } from "../lib/login-options"

type AddInstagramDialogProps = {
  canCreate?: boolean
  /** Which logins have a platform credential; only those are offered. */
  logins: InstagramLogins
  workspaceId?: string | null
  defaultOpen?: boolean
  open?: boolean
  onOpenChange?: (open: boolean) => void
}

function InstagramIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-12"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <radialGradient
          cx="30%"
          cy="107%"
          gradientUnits="userSpaceOnUse"
          id="ig-grad"
          r="150%"
        >
          <stop offset="0%" stopColor="#fdf497" />
          <stop offset="5%" stopColor="#fdf497" />
          <stop offset="45%" stopColor="#fd5949" />
          <stop offset="60%" stopColor="#d6249f" />
          <stop offset="90%" stopColor="#285AEB" />
        </radialGradient>
      </defs>
      <rect fill="url(#ig-grad)" height="24" rx="6" width="24" />
      <circle cx="12" cy="12" r="4.5" stroke="white" strokeWidth="1.8" />
      <circle cx="17.5" cy="6.5" fill="white" r="1.2" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg
      aria-hidden="true"
      className="size-12"
      fill="none"
      viewBox="0 0 24 24"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect fill="#1877F2" height="24" rx="6" width="24" />
      <path
        d="M16 8h-2a1 1 0 0 0-1 1v2h3l-.5 3H13v7h-3v-7H8v-3h2V9a4 4 0 0 1 4-4h2v3z"
        fill="white"
      />
    </svg>
  )
}

function DialogBody({
  logins,
  workspaceId,
}: {
  logins: InstagramLogins
  workspaceId?: string | null
}) {
  const t = useTranslations()
  const bothLogins = logins.direct && logins.facebook

  return (
    <div className={bothLogins ? "grid grid-cols-2 gap-4" : "grid gap-4"}>
      {logins.direct && (
        <LoginCard
          channel="instagram-direct"
          description={t("fields.instagram.loginDescription")}
          icon={<InstagramIcon />}
          label={t("fields.instagram.loginTitle")}
          workspaceId={workspaceId}
        />
      )}
      {logins.facebook && (
        <LoginCard
          channel="instagram-facebook"
          description={t("fields.instagram.facebookLoginDescription")}
          icon={<FacebookIcon />}
          label={t("fields.instagram.facebookLoginTitle")}
          workspaceId={workspaceId}
        />
      )}
    </div>
  )
}

function LoginCard({
  icon,
  label,
  description,
  channel,
  workspaceId,
}: {
  icon: ReactNode
  label: string
  description: string
  channel: "instagram-direct" | "instagram-facebook"
  workspaceId?: string | null
}) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-lg border p-6 text-center">
      {icon}
      <h3 className="font-semibold">{label}</h3>
      <p className="flex-1 text-muted-foreground text-sm">{description}</p>
      <Link
        className={buttonVariants({
          variant: "secondary",
          className: "w-full",
        })}
        href={`/channels/create?channel=${channel}${workspaceId ? `&workspaceId=${workspaceId}` : ""}`}
      >
        {label}
      </Link>
    </div>
  )
}

export function AddInstagramDialog({
  canCreate = true,
  logins,
  workspaceId,
  defaultOpen,
  open,
  onOpenChange,
}: AddInstagramDialogProps) {
  const t = useTranslations()

  const isControlled = open !== undefined

  if (isControlled) {
    return (
      <Dialog onOpenChange={onOpenChange} open={open}>
        <DialogContent className="sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle>
              {t("actions.addFeature", {
                feature: t("fields.instagram.label"),
              })}
            </DialogTitle>
          </DialogHeader>
          <DialogBody logins={logins} workspaceId={workspaceId} />
        </DialogContent>
      </Dialog>
    )
  }

  if (!canCreate) {
    return (
      <AddChannelButton canCreate={false} label={t("fields.instagram.label")} />
    )
  }

  return (
    <Dialog defaultOpen={defaultOpen} onOpenChange={onOpenChange}>
      <DialogTrigger
        render={
          <Button variant="secondary">
            <PlusCircleIcon className="h-4 w-4" />
            {t("actions.addFeature", { feature: t("fields.instagram.label") })}
          </Button>
        }
      />
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>
            {t("actions.addFeature", {
              feature: t("fields.instagram.label"),
            })}
          </DialogTitle>
        </DialogHeader>
        <DialogBody logins={logins} workspaceId={workspaceId} />
      </DialogContent>
    </Dialog>
  )
}
