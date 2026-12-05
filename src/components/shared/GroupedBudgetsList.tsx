import React, { useMemo, useState } from "react"
import { CalendarDays, ChevronDown, ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { groupBudgetsByDate } from "@/utils/dateGrouping"

interface DateGroupableBudget {
  id: string
  createdAt: string
  updatedAt?: string | null
}

interface GroupedBudgetsListProps<T extends DateGroupableBudget> {
  budgets: T[]
  renderItem?: (budget: T) => React.ReactNode
  renderGroupContent?: (items: T[], groupId: string) => React.ReactNode
}

export function GroupedBudgetsList<T extends DateGroupableBudget>({
  budgets,
  renderItem,
  renderGroupContent,
}: GroupedBudgetsListProps<T>) {
  const groups = useMemo(() => groupBudgetsByDate(budgets), [budgets])
  const [collapsedGroups, setCollapsedGroups] = useState<Set<string>>(
    new Set()
  )

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => {
      const next = new Set(prev)
      if (next.has(groupId)) {
        next.delete(groupId)
      } else {
        next.add(groupId)
      }
      return next
    })
  }

  if (groups.length === 0) {
    return null
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => {
        const isCollapsed = collapsedGroups.has(group.id)
        const count = group.items.length

        return (
          <div key={group.id} className="space-y-2">
            <Button
              type="button"
              variant="unstyled"
              size="auto"
              onClick={() => toggleGroup(group.id)}
              aria-expanded={!isCollapsed}
              className="flex w-full items-center justify-between rounded-xl border border-border bg-muted/60 px-3.5 py-2.5 text-left transition-colors hover:bg-muted hover:border-primary/30 group"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-card text-muted-foreground shadow-2xs border border-border group-hover:text-foreground transition-colors">
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
                  ) : (
                    <ChevronDown className="h-4 w-4" strokeWidth={1.75} />
                  )}
                </span>
                <CalendarDays
                  className="h-3.5 w-3.5 text-primary shrink-0"
                  strokeWidth={1.75}
                />
                <span className="font-display text-xs sm:text-sm font-bold text-foreground tracking-tight">
                  {group.label}
                </span>
              </div>

              <Badge
                variant="outline"
                className="bg-card text-muted-foreground border-border text-[11px] font-semibold px-2.5 py-0.5 shadow-2xs tabular-nums"
              >
                {count} {count === 1 ? "orçamento" : "orçamentos"}
              </Badge>
            </Button>

            {!isCollapsed && (
              <div className="animate-in fade-in duration-150">
                {renderGroupContent ? (
                  renderGroupContent(group.items, group.id)
                ) : renderItem ? (
                  <div className="space-y-2.5">
                    {group.items.map((item) => (
                      <React.Fragment key={item.id}>
                        {renderItem(item)}
                      </React.Fragment>
                    ))}
                  </div>
                ) : null}
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
