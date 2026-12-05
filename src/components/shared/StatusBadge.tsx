import { Badge } from "@/components/ui/badge"
import { cn } from "@/lib/utils"

export type StatusTone =
  | "emerald"
  | "amber"
  | "sky"
  | "rose"
  | "violet"
  | "slate"

interface StatusRule {
  label: string
  tone: StatusTone
}

const TONE_CLASSES: Record<StatusTone, string> = {
  emerald:
    "bg-emerald-500/10 text-emerald-700 border-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-300 dark:border-emerald-500/30",
  amber:
    "bg-amber-500/10 text-amber-800 border-amber-500/30 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30",
  sky: "bg-sky-500/10 text-sky-700 border-sky-500/25 dark:bg-sky-500/15 dark:text-sky-300 dark:border-sky-500/30",
  rose: "bg-rose-500/10 text-rose-700 border-rose-500/25 dark:bg-rose-500/15 dark:text-rose-300 dark:border-rose-500/30",
  violet:
    "bg-violet-500/10 text-violet-700 border-violet-500/25 dark:bg-violet-500/15 dark:text-violet-300 dark:border-violet-500/30",
  slate:
    "bg-slate-500/10 text-slate-700 border-slate-500/20 dark:bg-slate-400/15 dark:text-slate-300 dark:border-slate-400/25",
}

const DOT_CLASSES: Record<StatusTone, string> = {
  emerald: "bg-emerald-500",
  amber: "bg-amber-500",
  sky: "bg-sky-500",
  rose: "bg-rose-500",
  violet: "bg-violet-500",
  slate: "bg-slate-400",
}

const STATUS_MAP: Record<string, StatusRule> = {
  // Gerais / Clientes
  active: { label: "Ativo", tone: "emerald" },
  ativo: { label: "Ativo", tone: "emerald" },
  ativa: { label: "Ativa", tone: "emerald" },
  inactive: { label: "Inativo", tone: "slate" },
  inativo: { label: "Inativo", tone: "slate" },

  // Projetos & Obras
  in_progress: { label: "Em andamento", tone: "sky" },
  em_andamento: { label: "Em andamento", tone: "sky" },
  "em andamento": { label: "Em andamento", tone: "sky" },
  planning: { label: "Planejamento", tone: "sky" },
  planejamento: { label: "Planejamento", tone: "sky" },
  paused: { label: "Pausado", tone: "amber" },
  on_hold: { label: "Pausada", tone: "amber" },
  pausado: { label: "Pausado", tone: "amber" },
  completed: { label: "Concluído", tone: "emerald" },
  concluido: { label: "Concluído", tone: "emerald" },
  concluida: { label: "Concluída", tone: "emerald" },

  // Orçamentos & Medições
  draft: { label: "Rascunho", tone: "slate" },
  rascunho: { label: "Rascunho", tone: "slate" },
  sent: { label: "Enviado", tone: "sky" },
  enviado: { label: "Enviado", tone: "sky" },
  submitted: { label: "Aguardando Conferência", tone: "amber" },
  "aguardando conferência": { label: "Aguardando Conferência", tone: "amber" },
  pending: { label: "Pendente", tone: "amber" },
  pending_approval: { label: "Pendente", tone: "amber" },
  pendente: { label: "Pendente", tone: "amber" },
  "agu. aprovação": { label: "Agu. Aprovação", tone: "amber" },
  in_review: { label: "Em Revisão", tone: "amber" },
  approved: { label: "Aprovado", tone: "emerald" },
  aprovado: { label: "Aprovado", tone: "emerald" },
  aprovada: { label: "Aprovada", tone: "emerald" },
  converted: { label: "Convertido em Obra", tone: "emerald" },
  convertido: { label: "Convertido", tone: "emerald" },
  rejected: { label: "Reprovado", tone: "rose" },
  reprovado: { label: "Reprovado", tone: "rose" },
  rejeitado: { label: "Rejeitado", tone: "rose" },
  recusado: { label: "Recusado", tone: "rose" },
  revision_requested: { label: "Para Ajustar", tone: "amber" },
  rework: { label: "Ajustar", tone: "amber" },
  expired: { label: "Expirado", tone: "rose" },
  expirado: { label: "Expirado", tone: "rose" },
  canceled: { label: "Cancelado", tone: "rose" },
  cancelled: { label: "Cancelado", tone: "rose" },
  cancelado: { label: "Cancelado", tone: "rose" },

  // Equipe & Convites
  invite_sent: { label: "Convite Enviado", tone: "amber" },
  revoked: { label: "Revogado", tone: "rose" },
  revogado: { label: "Revogado", tone: "rose" },

  // Cargos RBAC
  master: { label: "Master", tone: "amber" },
  manager: { label: "Gestor", tone: "amber" },
  gestor: { label: "Gestor", tone: "amber" },
  project_supervisor: { label: "Supervisor", tone: "sky" },
  supervisor: { label: "Supervisor", tone: "sky" },
  member: { label: "Membro", tone: "slate" },
  membro: { label: "Membro", tone: "slate" },
  solo: { label: "Autônomo", tone: "violet" },
  autônomo: { label: "Autônomo", tone: "violet" },

  // Tipos de Cliente / Orçamento
  residential: { label: "Residencial", tone: "sky" },
  commercial: { label: "Construtora / Obra", tone: "amber" },
  architect_partner: { label: "Arquiteto / Parceiro", tone: "violet" },
  base: { label: "Base", tone: "slate" },
  additive: { label: "Aditivo", tone: "amber" },
  not_required: { label: "No Escopo", tone: "slate" },
}

export interface StatusBadgeProps {
  status: string
  label?: string
  tone?: StatusTone
  showDot?: boolean
  size?: "sm" | "md"
  className?: string
}

export function StatusBadge({
  status,
  label,
  tone,
  showDot = true,
  size = "md",
  className,
}: StatusBadgeProps) {
  const normalized = status.trim().toLowerCase()
  const rule = STATUS_MAP[normalized]

  const resolvedTone: StatusTone = tone ?? rule?.tone ?? "slate"
  const resolvedLabel = label ?? rule?.label ?? status

  return (
    <Badge
      variant="outline"
      className={cn(
        "inline-flex items-center gap-1.5 font-semibold whitespace-nowrap border leading-none",
        size === "sm"
          ? "px-2 py-0.5 text-[10px]"
          : "px-2.5 py-1 text-[11px]",
        TONE_CLASSES[resolvedTone],
        className
      )}
    >
      {showDot && (
        <span
          aria-hidden="true"
          className={cn(
            "rounded-full shrink-0",
            size === "sm" ? "h-1.5 w-1.5" : "h-1.5 w-1.5",
            DOT_CLASSES[resolvedTone]
          )}
        />
      )}
      <span>{resolvedLabel}</span>
    </Badge>
  )
}
