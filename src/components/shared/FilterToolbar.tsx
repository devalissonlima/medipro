import type { ReactNode } from "react"
import { LayoutGrid, List, Search, X } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { cn } from "@/lib/utils"

export interface FilterStatusOption<T extends string = string> {
  value: T
  label: string
  count?: number
}

export interface FilterToolbarProps<T extends string = string> {
  searchQuery: string
  onSearchChange: (value: string) => void
  searchPlaceholder?: string
  statusOptions?: FilterStatusOption<T>[]
  statusValue?: T
  onStatusChange?: (value: T) => void
  viewMode?: "cards" | "table"
  onViewModeChange?: (mode: "cards" | "table") => void
  extraFilters?: ReactNode
  actions?: ReactNode
  hasActiveFilters?: boolean
  onClearFilters?: () => void
  searchMaxWidthClass?: string
  className?: string
}

export function FilterToolbar<T extends string = string>({
  searchQuery,
  onSearchChange,
  searchPlaceholder = "Buscar...",
  statusOptions,
  statusValue,
  onStatusChange,
  viewMode,
  onViewModeChange,
  extraFilters,
  actions,
  hasActiveFilters = false,
  onClearFilters,
  searchMaxWidthClass = "max-w-md",
  className,
}: FilterToolbarProps<T>) {
  return (
    <div
      className={cn(
        "rounded-xl border border-border bg-card p-3.5 shadow-2xs space-y-3",
        className
      )}
    >
      {/* Linha superior: Busca + Filtros extras + Toggle de Visualização + Ações */}
      <div className="flex flex-col lg:flex-row gap-3 lg:items-center lg:justify-between">
        <div className="flex flex-col sm:flex-row gap-2.5 flex-1 items-stretch sm:items-center min-w-0">
          <div className={cn("relative flex-1 min-w-0", searchMaxWidthClass)}>
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none"
              strokeWidth={1.75}
            />
            <Input
              placeholder={searchPlaceholder}
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              className="pl-9 pr-8 h-11 md:h-9 text-base md:text-xs"
            />
            {searchQuery && (
              <Button
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => onSearchChange("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                aria-label="Limpar busca"
              >
                <X className="h-3.5 w-3.5" strokeWidth={1.75} />
              </Button>
            )}
          </div>

          {extraFilters && (
            <div className="flex flex-wrap items-center gap-2">
              {extraFilters}
            </div>
          )}
        </div>

        {(viewMode && onViewModeChange) || actions ? (
          <div className="flex items-center justify-end gap-2 shrink-0">
            {viewMode && onViewModeChange && (
              <div
                className="hidden md:inline-flex items-center rounded-lg border border-border bg-muted/60 p-0.5"
                role="group"
                aria-label="Modo de exibição"
              >
                <Button
                  type="button"
                  variant="unstyled"
                  size="auto"
                  onClick={() => onViewModeChange("cards")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all",
                    viewMode === "cards"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  aria-pressed={viewMode === "cards"}
                >
                  <LayoutGrid className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Cards</span>
                </Button>
                <Button
                  type="button"
                  variant="unstyled"
                  size="auto"
                  onClick={() => onViewModeChange("table")}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-all",
                    viewMode === "table"
                      ? "bg-card text-foreground shadow-2xs"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                  aria-pressed={viewMode === "table"}
                >
                  <List className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>Tabela</span>
                </Button>
              </div>
            )}

            {actions}
          </div>
        ) : null}
      </div>

      {/* Linha inferior: Pílulas de Status com contadores */}
      {statusOptions && statusOptions.length > 0 && onStatusChange && (
        <div className="flex flex-wrap items-center justify-between gap-2 pt-2.5 border-t border-border/70">
          <div className="flex items-center gap-2 md:gap-1.5 overflow-x-auto flex-nowrap scrollbar-none -mx-1 px-1 pb-0.5">
            {statusOptions.map((opt) => {
              const isSelected = statusValue === opt.value
              return (
                <Button
                  key={opt.value}
                  type="button"
                  variant="unstyled"
                  size="auto"
                  onClick={() => onStatusChange(opt.value)}
                  className={cn(
                    "shrink-0 min-h-11 md:min-h-0 inline-flex items-center gap-1.5 rounded-full px-3.5 py-2 md:px-3 md:py-1 text-xs transition-all whitespace-nowrap",
                    isSelected
                      ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                      : "bg-muted/70 text-muted-foreground font-medium hover:bg-muted hover:text-foreground"
                  )}
                >
                  <span>{opt.label}</span>
                  {opt.count !== undefined && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                        isSelected
                          ? "bg-black/15 text-primary-foreground dark:bg-black/25"
                          : "bg-card text-foreground border border-border"
                      )}
                    >
                      {opt.count}
                    </span>
                  )}
                </Button>
              )
            })}
          </div>

          {hasActiveFilters && onClearFilters && (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={onClearFilters}
              className="text-xs text-primary hover:bg-primary/10 min-h-10 md:min-h-0 md:h-7 px-2.5 shrink-0"
            >
              Limpar filtros
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
