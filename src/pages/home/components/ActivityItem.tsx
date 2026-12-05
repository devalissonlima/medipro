import React from "react"
import { useNavigate } from "react-router-dom"
import {
  Activity,
  CheckCircle2,
  ChevronRight,
  Clock,
  FileCheck2,
  FilePlus,
  FileText,
  FolderPlus,
  Layers,
  RefreshCw,
  RotateCcw,
  Send,
  UserMinus,
  UserPlus,
  XCircle,
  type LucideIcon,
} from "lucide-react"
import type { ActivityEvent } from "@/types/activity"
import { formatCurrency } from "@/utils/calculations"
import { formatRelativeTime } from "@/utils/dateUtils"

interface ActivityItemProps {
  event: ActivityEvent
}

interface EventConfig {
  icon: LucideIcon
  iconBg: string
  badgeText: string
  badgeClass: string
}

const DEFAULT_EVENT_CONFIG: EventConfig = {
  icon: Activity,
  iconBg: "bg-muted text-muted-foreground border-border",
  badgeText: "Atividade Operacional",
  badgeClass: "border-border bg-muted text-muted-foreground",
}

const EVENT_CONFIG_MAP: Record<string, EventConfig> = {
  measurement_created: {
    icon: FilePlus,
    iconBg: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
    badgeText: "Nova Medição",
    badgeClass:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  measurement_submitted: {
    icon: Send,
    iconBg: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
    badgeText: "Medição Enviada",
    badgeClass:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  measurement_approved: {
    icon: CheckCircle2,
    iconBg:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    badgeText: "Medição Aprovada",
    badgeClass:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  measurement_revision_requested: {
    icon: RotateCcw,
    iconBg:
      "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25",
    badgeText: "Revisão Solicitada",
    badgeClass:
      "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  measurement_rework: {
    icon: RotateCcw,
    iconBg:
      "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25",
    badgeText: "Retrabalho Solicitado",
    badgeClass:
      "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  measurement_rejected: {
    icon: XCircle,
    iconBg: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
    badgeText: "Medição Rejeitada",
    badgeClass:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  team_member_joined: {
    icon: UserPlus,
    iconBg:
      "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20",
    badgeText: "Membro na Equipe",
    badgeClass:
      "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  team_member_invited: {
    icon: UserPlus,
    iconBg:
      "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20",
    badgeText: "Convite Enviado",
    badgeClass:
      "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  team_member_activated: {
    icon: UserPlus,
    iconBg:
      "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20",
    badgeText: "Acesso Ativado",
    badgeClass:
      "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  team_member_left: {
    icon: UserMinus,
    iconBg: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
    badgeText: "Saída da Equipe",
    badgeClass:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  team_member_revoked: {
    icon: UserMinus,
    iconBg: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
    badgeText: "Acesso Revogado",
    badgeClass:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  team_member_deactivated: {
    icon: UserMinus,
    iconBg: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
    badgeText: "Acesso Desativado",
    badgeClass:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  budget_sent: {
    icon: Send,
    iconBg: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
    badgeText: "Orçamento Enviado",
    badgeClass:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  budget_in_review: {
    icon: FileText,
    iconBg:
      "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25",
    badgeText: "Orçamento em Análise",
    badgeClass:
      "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  budget_approved: {
    icon: CheckCircle2,
    iconBg:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    badgeText: "Orçamento Aprovado",
    badgeClass:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  budget_rejected: {
    icon: XCircle,
    iconBg: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
    badgeText: "Orçamento Rejeitado",
    badgeClass:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  budget_expired: {
    icon: Clock,
    iconBg:
      "bg-slate-500/10 text-slate-700 dark:text-slate-300 border-slate-500/20",
    badgeText: "Orçamento Expirado",
    badgeClass:
      "border-slate-500/25 bg-slate-500/10 text-slate-700 dark:text-slate-300",
  },
  budget_converted: {
    icon: FileCheck2,
    iconBg:
      "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300 border-emerald-500/20",
    badgeText: "Orçamento Convertido",
    badgeClass:
      "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  },
  budget_cancelled: {
    icon: XCircle,
    iconBg: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
    badgeText: "Orçamento Cancelado",
    badgeClass:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  project_created: {
    icon: FolderPlus,
    iconBg: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
    badgeText: "Obra Criada",
    badgeClass:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
  project_status_changed: {
    icon: RefreshCw,
    iconBg:
      "bg-amber-500/10 text-amber-800 dark:text-amber-300 border-amber-500/25",
    badgeText: "Status da Obra Alterado",
    badgeClass:
      "border-amber-500/25 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  },
  project_member_assigned: {
    icon: UserPlus,
    iconBg:
      "bg-violet-500/10 text-violet-700 dark:text-violet-300 border-violet-500/20",
    badgeText: "Membro na Obra",
    badgeClass:
      "border-violet-500/25 bg-violet-500/10 text-violet-700 dark:text-violet-300",
  },
  project_member_removed: {
    icon: UserMinus,
    iconBg: "bg-rose-500/10 text-rose-700 dark:text-rose-300 border-rose-500/20",
    badgeText: "Removido da Obra",
    badgeClass:
      "border-rose-500/25 bg-rose-500/10 text-rose-700 dark:text-rose-300",
  },
  project_scope_updated: {
    icon: Layers,
    iconBg: "bg-sky-500/10 text-sky-700 dark:text-sky-300 border-sky-500/20",
    badgeText: "Escopo Atualizado",
    badgeClass:
      "border-sky-500/25 bg-sky-500/10 text-sky-700 dark:text-sky-300",
  },
}

function getEventConfig(eventType: string): EventConfig {
  return EVENT_CONFIG_MAP[eventType] ?? DEFAULT_EVENT_CONFIG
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
          e.preventDefault()
          handleClick()
        }
      }}
      className="group relative z-10 flex cursor-pointer items-start gap-3.5 rounded-xl border border-border bg-card p-3.5 shadow-2xs transition-all hover:border-primary/45 hover:shadow-card focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <div
        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border bg-card ${config.iconBg}`}
      >
        <Icon className="h-4 w-4" strokeWidth={1.75} />
      </div>

      <div className="flex-1 min-w-0 space-y-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold text-foreground">
            {event.actorName}
          </span>
          <span
            className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${config.badgeClass}`}
          >
            {config.badgeText}
          </span>
          <span className="ml-auto flex items-center gap-1 text-[11px] text-muted-foreground tabular-nums">
            <Clock className="h-3 w-3" strokeWidth={1.75} />
            {formatRelativeTime(event.timestamp)}
          </span>
        </div>

        <p className="text-sm font-medium text-foreground truncate">
          {event.targetTitle}
        </p>

        {event.reason && (
          <p className="rounded-lg border border-amber-500/25 bg-amber-500/10 px-2.5 py-1 text-xs text-amber-800 dark:text-amber-200">
            <span className="font-semibold">Motivo:</span> {event.reason}
          </p>
        )}

        {event.amount !== null && event.amount !== undefined && (
          <div className="text-xs font-bold text-primary font-mono tabular-nums">
            {formatCurrency(event.amount)}
          </div>
        )}
      </div>

      <div className="self-center pl-1 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-primary">
        <ChevronRight className="h-4 w-4" strokeWidth={1.75} />
      </div>
    </div>
  )
}
