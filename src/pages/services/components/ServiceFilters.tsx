import {
  FilterToolbar,
  type FilterStatusOption,
} from "@/components/shared/FilterToolbar"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import type { CatalogItemType, ServiceViewMode } from "@/types/service"

const ITEM_TYPE_TABS: Array<{ value: CatalogItemType | "all"; label: string }> =
  [
    { value: "all", label: "Todos" },
    { value: "labor", label: "Mão de Obra" },
    { value: "material", label: "Materiais" },
    { value: "subcontract", label: "Ajudantes / Terceiros" },
  ]

interface ServiceFiltersProps {
  searchTerm: string
  selectedCategory: string
  selectedItemType: CatalogItemType | "all"
  viewMode: ServiceViewMode
  categoriesList: string[]
  categoryCounts: Record<string, number>
  itemTypeCounts: Record<CatalogItemType | "all", number>
  totalCount: number
  filteredCount: number
  onSearchChange: (value: string) => void
  onCategoryChange: (category: string) => void
  onItemTypeChange: (itemType: CatalogItemType | "all") => void
  onViewModeChange: (mode: ServiceViewMode) => void
  onClearFilters: () => void
}

export function ServiceFilters({
  searchTerm,
  selectedCategory,
  selectedItemType,
  viewMode,
  categoriesList,
  categoryCounts,
  itemTypeCounts,
  totalCount,
  filteredCount,
  onSearchChange,
  onCategoryChange,
  onItemTypeChange,
  onViewModeChange,
  onClearFilters,
}: ServiceFiltersProps) {
  const hasActiveFilters =
    searchTerm !== "" ||
    selectedCategory !== "Todas" ||
    selectedItemType !== "all"

  const categoryStatusOptions: FilterStatusOption<string>[] = categoriesList.map(
    (category) => ({
      value: category,
      label: category,
      count: categoryCounts[category] || 0,
    })
  )

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-2 overflow-x-auto flex-nowrap scrollbar-none pb-0.5">
        {ITEM_TYPE_TABS.map((tab) => {
          const isSelected = selectedItemType === tab.value
          const count = itemTypeCounts[tab.value] || 0
          return (
            <Button
              key={tab.value}
              type="button"
              variant="unstyled"
              size="auto"
              onClick={() => onItemTypeChange(tab.value)}
              className={cn(
                "shrink-0 min-h-11 md:min-h-0 inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition-all border whitespace-nowrap",
                isSelected
                  ? "bg-primary text-primary-foreground border-primary shadow-2xs"
                  : "bg-card text-muted-foreground border-border hover:bg-muted hover:text-foreground"
              )}
            >
              <span>{tab.label}</span>
              <span
                className={cn(
                  "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                  isSelected
                    ? "bg-black/15 text-primary-foreground dark:bg-black/25"
                    : "bg-muted text-foreground"
                )}
              >
                {count}
              </span>
            </Button>
          )
        })}
      </div>

      <FilterToolbar
        searchQuery={searchTerm}
        onSearchChange={onSearchChange}
        searchPlaceholder="Buscar por nome, tag ou categoria..."
        statusOptions={categoryStatusOptions}
        statusValue={selectedCategory}
        onStatusChange={onCategoryChange}
        viewMode={viewMode === "grid" ? "cards" : "table"}
        onViewModeChange={(mode) =>
          onViewModeChange(mode === "cards" ? "grid" : "table")
        }
        hasActiveFilters={hasActiveFilters}
        onClearFilters={onClearFilters}
        actions={
          hasActiveFilters ? (
            <span className="hidden xl:inline text-[11px] font-medium text-muted-foreground tabular-nums">
              {filteredCount} de {totalCount}
            </span>
          ) : undefined
        }
      />
    </div>
  )
}
