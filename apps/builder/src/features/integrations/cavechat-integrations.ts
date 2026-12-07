import {
  INTEGRATION_SETTINGS_REGISTRY,
  type IntegrationSettingsEntry,
} from "@/features/integrations/settings-registry"

/**
 * CaveChat: integrations the product does not use — e-mail marketing (the
 * CaveChat has no e-mail channel) and payments. They leave the Configurações ›
 * Integrações list only; each page still exists, so an integration someone
 * already set up keeps working.
 *
 * Kept apart from `INTEGRATION_SETTINGS_REGISTRY` so the registry stays the
 * same as upstream ChatbotX.
 */
export const CAVECHAT_HIDDEN_INTEGRATION_SLUGS: readonly string[] = [
  "stripe",
  "paypal",
  "active-campaign",
  "get-response",
  "mailchimp",
  "mailer-lite",
  "moosend",
  "drip",
  "sendgrid",
  "klaviyo",
]

export const CAVECHAT_INTEGRATION_SETTINGS: readonly IntegrationSettingsEntry[] =
  INTEGRATION_SETTINGS_REGISTRY.filter(
    (integration) =>
      !CAVECHAT_HIDDEN_INTEGRATION_SLUGS.includes(integration.slug),
  )
