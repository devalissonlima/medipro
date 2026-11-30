import React, { useMemo, useState } from "react"
import { CalendarDays, ChevronDown, ChevronRight } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { groupMeasurementsByDate } from "@/utils/dateGrouping"

interface DateGroupableMeasurement {
  id: string
  date?: string
  referenceDate?: string
  updatedAt?: string | null
  createdAt: string
}

interface GroupedMeasurementsListProps<T extends DateGroupableMeasurement> {
  measurements: T[]
  renderItem?: (measurement: T) => React.ReactNode
  renderGroupContent?: (items: T[], groupId: string) => React.ReactNode
}

export function GroupedMeasurementsList<T extends DateGroupableMeasurement>({
  measurements,
  renderItem,
  renderGroupContent,
}: GroupedMeasurementsListProps<T>) {
  const groups = useMemo(
    () => groupMeasurementsByDate(measurements),
    [measurements]
  )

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
              className="flex w-full items-center justify-between rounded-xl border border-slate-200/80 bg-slate-100/80 px-3.5 py-2.5 text-left transition-colors hover:bg-slate-200/60 hover:border-slate-300 group"
            >
              <div className="flex items-center gap-2">
                <span className="flex h-6 w-6 items-center justify-center rounded-md bg-white text-slate-600 shadow-2xs border border-slate-200/80 group-hover:text-slate-900 transition-colors">
                  {isCollapsed ? (
                    <ChevronRight className="h-4 w-4" />
                  ) : (
                    <ChevronDown className="h-4 w-4" />
                  )}
                </span>
                <CalendarDays className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                <span className="text-xs sm:text-sm font-bold text-slate-900 tracking-tight">
                  {group.label}
                </span>
              </div>

              <Badge
                variant="outline"
                className="bg-white text-slate-600 border-slate-200/90 text-[11px] font-semibold px-2.5 py-0.5 shadow-2xs"
              >
                {count} {count === 1 ? "medição" : "medições"}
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
