import {
  nodeTypeSchema,
  performActionNodeDefaultFn,
  performActionNodeSchema,
} from "@chatbotx.io/flow-config"
import { ZapIcon } from "lucide-react"
import type { TranslationFn } from "../types"
import { cavechatPerformActionMenus } from "./cavechat-menu"

const performActionNodeConfig = (t: TranslationFn) => ({
  defaultFn: performActionNodeDefaultFn,
  icon: ZapIcon,
  label: t("flows.actions.performAction"),
  menus: cavechatPerformActionMenus,
  type: nodeTypeSchema.enum.performAction,
  validator: performActionNodeSchema,
})

export default performActionNodeConfig
