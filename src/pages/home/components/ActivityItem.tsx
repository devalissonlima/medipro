import React from "react"
import { useNavigate } from "react-router-dom"
import {
  Activity,
  CheckCircle2,
  ChevronRight,
  Clock,
  FilePlus,
  RotateCcw,
  UserMinus,
  UserPlus,
} from "lucide-react"
import type { ActivityEvent } from "@/types/activity"
import { formatCurrency } from "@/utils/calculations"
import { formatRelativeTime } from "@/utils/dateUtils"

interface ActivityItemProps {
  event: ActivityEvent
}

function getEventConfig(eventType: string) {
  if (
    eventType === "measurement_created" ||
    eventType === "measurement_submitted"
  ) {
    return {
      icon: FilePlus,
      iconBg: "bg-blue-500/10 text-blue-600",
      badgeText:
        eventType === "measurement_submitted"
          ? "Medição Enviada"
          : "Nova Medição",
      badgeClass: "border-blue-500/20 bg-blue-500/10 text-blue-700",
    }
  }

  if (eventType === "measurement_approved") {
    return {
      icon: CheckCircle2,
      iconBg: "bg-emerald-500/10 text-emerald-600",
      badgeText: "Aprovada",
      badgeClass: "border-emerald-500/20 bg-emerald-500/10 text-emerald-700",
    }
  }

  if (
    eventType === "measurement_rejected" ||
    eventType === "measurement_revision_requested" ||
    eventType === "measurement_rework"
  ) {
    return {
      icon: RotateCcw,
      iconBg: "bg-amber-500/15 text-amber-600",
      badgeText:
        eventType === "measurement_rejected"
          ? "Rejeitada"
          : "Revisão Solicitada",
      badgeClass: "border-amber-500/20 bg-amber-500/10 text-amber-700",
    }
  }

  if (
    eventType === "team_member_joined" ||
    eventType === "team_member_invited" ||
    eventType === "team_member_activated"
  ) {
    return {
      icon: UserPlus,
      iconBg: "bg-purple-500/10 text-purple-600",
      badgeText:
        eventType === "team_member_invited"
          ? "Convite Enviado"
          : "Membro na Equipe",
      badgeClass: "border-purple-500/20 bg-purple-500/10 text-purple-700",
    }
  }

  if (
    eventType === "team_member_left" ||
    eventType === "team_member_revoked" ||
    eventType === "team_member_deactivated"
  ) {
    return {
      icon: UserMinus,
      iconBg: "bg-rose-500/10 text-rose-600",
      badgeText: "Acesso Alterado",
      badgeClass: "border-rose-500/20 bg-rose-500/10 text-rose-700",
    }
  }

  return {
    icon: Activity,
    iconBg: "bg-muted text-muted-foreground",
    badgeText: eventType.replace(/_/g, " "),
    badgeClass: "border-border bg-muted text-muted-foreground",
  }
}

export const ActivityItem: React.FC<ActivityItemProps> = ({ event }) => {
  const navigate = useNavigate()
  const config = getEventConfig(event.eventType)
  const Icon = config.icon

  const handleClick = () => {
    if (event.targetRoute) {
      navigate(event.targetRoute)
    }
  }

  return (
    <div
      onClick={handleClick}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          handleClick()
        }
      }}
      className="group relative flex cursor-pointer items-start gap-3.5 rounded-lg border border-border/80 bg-card p-3.5 shadow-xs transition-all hover:border-primary/40 hover:bg-accent/40"
    >
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${config.iconBg}`}
      >
        <Icon className="h-4 w-4" />
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-foreground">
            {event.actorName}
          </span>
          <span
            className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${config.badgeClass}`}
          >
            {config.badgeText}
          </span>
          <span className="ml-auto flex items-center gap-1 text-[11px] text-muted-foreground">
            <Clock className="h-3 w-3" />
            {formatRelativeTime(event.timestamp)}
          </span>
        </div>

        <p className="text-sm font-medium text-foreground truncate">
          {event.targetTitle}
        </p>

        {event.reason && (
          <p className="rounded-md border border-amber-500/20 bg-amber-500/5 px-2 py-1 text-xs text-amber-700">
            <span className="font-semibold">Motivo:</span> {event.reason}
          </p>
        )}

        {event.amount !== null && event.amount !== undefined && (
          <div className="text-xs font-semibold text-primary">
            {formatCurrency(event.amount)}
          </div>
        )}
      </div>

      <div className="self-center pl-1 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground">
        <ChevronRight className="h-4 w-4" />
      </div>
    </div>
  )
}
