import React from "react"
import { History, Inbox } from "lucide-react"
import { EmptyState } from "@/components/shared/EmptyState"
import { Button } from "@/components/ui/button"
import { Skeleton } from "@/components/ui/skeleton"
import { cn } from "@/lib/utils"
import type { ActivityEvent, ActivityTab } from "@/types/activity"
import { ActivityItem } from "./ActivityItem"

interface ActivityTimeline24hProps {
  events: ActivityEvent[]
  activeTab: ActivityTab
  tabCounts: Record<ActivityTab, number>
  onTabChange: (tab: ActivityTab) => void
  isLoading?: boolean
}

export const ActivityTimeline24h: React.FC<ActivityTimeline24hProps> = ({
  events,
  activeTab,
  tabCounts,
  onTabChange,
  isLoading = false,
}) => {
  const tabs: { id: ActivityTab; label: string }[] = [
    { id: "all", label: "Todas" },
    { id: "measurements", label: "Medições" },
    { id: "team", label: "Equipe" },
  ]

  return (
    <div className="space-y-4 rounded-xl border border-border bg-card p-5 shadow-card">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg border border-primary/20 bg-primary/10 text-primary shrink-0">
            <History className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div>
            <h2 className="font-display text-base font-bold text-foreground">
              Histórico Operacional (Últimas 24h)
            </h2>
            <p className="text-xs text-muted-foreground">
              Acompanhamento cronológico de medições e movimentações do workspace
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          {tabs.map((tab) => {
            const isActive = activeTab === tab.id
            const count = tabCounts[tab.id]

            return (
              <Button
                key={tab.id}
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => onTabChange(tab.id)}
                className={cn(
                  "flex items-center gap-1.5 rounded-full px-3 py-1 text-xs transition-all",
                  isActive
                    ? "bg-primary text-primary-foreground font-semibold shadow-2xs"
                    : "bg-muted/70 text-muted-foreground font-medium hover:bg-muted hover:text-foreground"
                )}
              >
                <span>{tab.label}</span>
                <span
                  className={cn(
                    "rounded-full px-1.5 py-0.5 text-[10px] font-bold tabular-nums",
                    isActive
                      ? "bg-black/15 text-primary-foreground dark:bg-black/25"
                      : "bg-card text-foreground border border-border"
                  )}
                >
                  {count}
                </span>
              </Button>
            )
          })}
        </div>
      </div>

      <div className="border-t border-border/70 pt-3">
        {isLoading ? (
          <div className="space-y-2.5">
            {Array.from({ length: 3 }).map((_, idx) => (
              <Skeleton key={idx} className="h-16 w-full rounded-xl" />
            ))}
          </div>
        ) : events.length === 0 ? (
          <EmptyState
            compact
            icon={Inbox}
            title="Nenhuma atividade registrada nas últimas 24 horas"
            description="Novas medições enviadas, aprovações, revisões e movimentações de equipe aparecerão automaticamente nesta linha do tempo."
            className="border-none bg-transparent py-6"
          />
        ) : (
          <div className="relative space-y-2.5 before:hidden sm:before:block before:absolute before:left-8 before:top-4 before:bottom-4 before:w-px before:bg-border/70">
            {events.map((event) => (
              <ActivityItem key={event.id} event={event} />
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
