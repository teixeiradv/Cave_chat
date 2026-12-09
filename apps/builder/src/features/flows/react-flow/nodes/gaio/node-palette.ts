import { type NodeType, nodeTypeSchema } from "@chatbotx.io/flow-config"

/**
 * DarkChat: one color per kind of step, shared by the card (icon + top
 * accent), the zoomed-out label and the minimap, so a large flow can be read
 * at a glance.
 */
export type NodeTone = {
  /** Icon badge background + foreground. */
  badge: string
  /** Top accent line of the card. */
  accent: string
  /** Minimap fill. */
  hex: string
}

const TONES = {
  message: {
    badge: "bg-sky-500/15 text-sky-400",
    accent: "bg-sky-500",
    hex: "#0ea5e9",
  },
  wait: {
    badge: "bg-amber-500/15 text-amber-400",
    accent: "bg-amber-500",
    hex: "#f59e0b",
  },
  condition: {
    badge: "bg-violet-500/15 text-violet-400",
    accent: "bg-violet-500",
    hex: "#8b5cf6",
  },
  split: {
    badge: "bg-fuchsia-500/15 text-fuchsia-400",
    accent: "bg-fuchsia-500",
    hex: "#d946ef",
  },
  action: {
    badge: "bg-emerald-500/15 text-emerald-400",
    accent: "bg-emerald-500",
    hex: "#10b981",
  },
  mail: {
    badge: "bg-rose-500/15 text-rose-400",
    accent: "bg-rose-500",
    hex: "#f43f5e",
  },
  flow: {
    badge: "bg-indigo-500/15 text-indigo-400",
    accent: "bg-indigo-500",
    hex: "#6366f1",
  },
  other: {
    badge: "bg-zinc-500/15 text-zinc-300",
    accent: "bg-zinc-500",
    hex: "#71717a",
  },
} satisfies Record<string, NodeTone>

export function getNodeTone(type: string | undefined): NodeTone {
  switch (type as NodeType) {
    case nodeTypeSchema.enum.sendMessage:
      return TONES.message
    case nodeTypeSchema.enum.wait:
      return TONES.wait
    case nodeTypeSchema.enum.condition:
      return TONES.condition
    case nodeTypeSchema.enum.splitTraffic:
      return TONES.split
    case nodeTypeSchema.enum.performAction:
      return TONES.action
    case nodeTypeSchema.enum.sendMail:
      return TONES.mail
    case nodeTypeSchema.enum.startFlow:
      return TONES.flow
    default:
      return TONES.other
  }
}
