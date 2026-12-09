"use client"

import { Button } from "@chatbotx.io/ui/components/ui/button"
import { Input } from "@chatbotx.io/ui/components/ui/input"
import { cn } from "@chatbotx.io/ui/lib/utils"
import {
  ArrowLeftIcon,
  ArrowRightIcon,
  SearchIcon,
  StoreIcon,
  UploadIcon,
} from "lucide-react"
import Link from "next/link"
import { useTranslations } from "next-intl"
import { parseAsString, useQueryState } from "nuqs"
import type { ReactNode } from "react"
import {
  filterStoreTemplates,
  type StoreCatalogTemplate,
  shouldShowCategoryFilter,
} from "../lib/filter-store-templates"

type StoreCatalogProps = {
  tenantName: string
  /** Viewer is a platform super admin: the empty state links to the admin. */
  canPublish?: boolean
  /** Viewer has a session: the empty state links back to the panel. */
  isSignedIn?: boolean
  categories: { id: string; name: string }[]
  templates: StoreCatalogTemplate[]
}

/**
 * The public store: a page heading with search, one chip per category (with
 * its template count) and a card per template. The whole catalog is loaded
 * once (it is capped per tenant), so switching category and searching are
 * client-side. Both live in the URL, so a view can be shared.
 */
export function StoreCatalog({
  tenantName,
  categories,
  templates,
  canPublish = false,
  isSignedIn = false,
}: StoreCatalogProps) {
  const t = useTranslations("templateStore.store")
  const tTitle = useTranslations("templateStore")
  const [categoryParam, setCategoryParam] = useQueryState(
    "category",
    parseAsString.withOptions({ clearOnDefault: true }),
  )
  const [query, setQuery] = useQueryState(
    "q",
    parseAsString.withDefault("").withOptions({ clearOnDefault: true }),
  )

  const heading = (
    <div className="space-y-2">
      <h1 className="font-bold text-3xl tracking-tight sm:text-4xl">
        {tTitle("title")}
      </h1>
      <p className="max-w-2xl text-muted-foreground">
        {t("subtitle")} Escolha um modelo de automação pronto, veja o que ele
        faz e instale no seu espaço de trabalho.
      </p>
    </div>
  )

  if (templates.length === 0) {
    return (
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 pt-4 sm:pt-10">
        {heading}
        <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed bg-card px-6 py-16 text-center">
          <span className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary [&>svg]:size-6">
            <StoreIcon />
          </span>
          <div className="space-y-1">
            <p className="font-semibold">{t("empty")}</p>
            <p className="max-w-md text-muted-foreground text-sm">
              {canPublish
                ? "Publique templates no painel de administração para que eles apareçam aqui para todos os usuários."
                : "Assim que novos modelos forem publicados, eles aparecem aqui. Enquanto isso, você pode criar suas automações do zero no painel."}
            </p>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {canPublish ? (
              <Button
                nativeButton={false}
                render={<Link href="/admin/template-store" />}
              >
                <UploadIcon aria-hidden />
                Publicar templates
              </Button>
            ) : null}
            <Button
              nativeButton={false}
              render={<Link href="/" />}
              variant={canPublish ? "outline" : "default"}
            >
              <ArrowLeftIcon aria-hidden />
              {isSignedIn ? "Voltar ao painel" : "Ir para o painel"}
            </Button>
          </div>
        </div>
      </div>
    )
  }

  const showCategoryFilter = shouldShowCategoryFilter({ categories, templates })

  // No category (or an unknown or stale one in the URL) means every template.
  const activeCategory = showCategoryFilter
    ? categories.find((category) => category.id === categoryParam)
    : undefined
  const visible = filterStoreTemplates({
    templates,
    categoryId: activeCategory?.id,
    query,
  })
  const publisherOf = (template: StoreCatalogTemplate): string =>
    template.publisherName ?? tenantName
  const countInCategory = (categoryId: string): number =>
    templates.filter((template) => template.categoryIds.includes(categoryId))
      .length

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8 pt-4 sm:pt-10">
      <div className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        {heading}
        <div className="relative w-full sm:max-w-xs">
          <SearchIcon className="pointer-events-none absolute start-3 top-3 size-4 text-muted-foreground" />
          <Input
            aria-label={t("search")}
            className="h-10 rounded-lg bg-background ps-9"
            onChange={(event) => setQuery(event.target.value)}
            placeholder={t("search")}
            type="search"
            value={query}
          />
        </div>
      </div>

      {showCategoryFilter ? (
        <fieldset className="m-0 flex min-w-0 flex-wrap gap-2 border-0 p-0">
          <legend className="sr-only">{t("categories")}</legend>
          <CategoryChip
            count={templates.length}
            isActive={activeCategory === undefined}
            label={t("all")}
            onSelect={() => setCategoryParam(null)}
          />
          {categories.map((category) => (
            <CategoryChip
              count={countInCategory(category.id)}
              isActive={category.id === activeCategory?.id}
              key={category.id}
              label={category.name}
              onSelect={() =>
                // Clicking the chosen category again clears the filter.
                setCategoryParam(
                  category.id === activeCategory?.id ? null : category.id,
                )
              }
            />
          ))}
        </fieldset>
      ) : null}

      {visible.length === 0 ? (
        <StoreMessage icon={<SearchIcon />} text={t("noResults")}>
          <Button
            onClick={() => setQuery(null)}
            type="button"
            variant="outline"
          >
            {t("clearSearch")}
          </Button>
        </StoreMessage>
      ) : (
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((template) => (
            <li key={template.templateId}>
              <Link
                className="group flex h-full flex-col gap-4 rounded-2xl border bg-card p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md focus-visible:outline-2 focus-visible:outline-ring"
                href={template.href}
              >
                <div className="flex items-center gap-4">
                  {/* biome-ignore lint/performance/noImgElement: external, unoptimized template thumbnail resolved from publisher-uploaded storage */}
                  <img
                    alt=""
                    className="size-14 shrink-0 rounded-xl bg-white object-cover"
                    height={56}
                    src={template.imageUrl}
                    width={56}
                  />
                  <div className="min-w-0">
                    <p
                      className="line-clamp-2 break-words font-semibold leading-snug"
                      title={template.name}
                    >
                      {template.name}
                    </p>
                    <p
                      className="truncate text-muted-foreground text-sm"
                      title={publisherOf(template)}
                    >
                      {t("by", { publisherName: publisherOf(template) })}
                    </p>
                  </div>
                </div>
                {template.description ? (
                  <p className="line-clamp-2 text-muted-foreground text-sm">
                    {template.description}
                  </p>
                ) : null}
                {/* DarkChat: explicit affordance; the share page shows the
                    details and the "Instalar" button. */}
                <span className="mt-auto inline-flex items-center gap-1 font-medium text-primary text-sm">
                  Ver detalhes e usar
                  <ArrowRightIcon
                    aria-hidden
                    className="size-4 transition-transform group-hover:translate-x-0.5"
                  />
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function CategoryChip({
  label,
  count,
  isActive,
  onSelect,
}: {
  label: string
  count: number
  isActive: boolean
  onSelect: () => void
}) {
  return (
    <Button
      aria-pressed={isActive}
      className="min-w-0 max-w-full rounded-full"
      onClick={onSelect}
      type="button"
      variant={isActive ? "default" : "outline"}
    >
      <span className="truncate" title={label}>
        {label}
      </span>
      <span
        className={cn(
          "shrink-0 text-xs tabular-nums",
          isActive ? "opacity-80" : "text-muted-foreground",
        )}
      >
        {count}
      </span>
    </Button>
  )
}

function StoreMessage({
  icon,
  text,
  children,
}: {
  icon: ReactNode
  text: string
  children?: ReactNode
}) {
  return (
    <div className="flex flex-col items-center gap-3 py-16 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-background text-muted-foreground [&>svg]:size-5">
        {icon}
      </span>
      <p className="text-muted-foreground">{text}</p>
      {children}
    </div>
  )
}
