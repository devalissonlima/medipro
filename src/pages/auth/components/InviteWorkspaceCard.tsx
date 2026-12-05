import {
  Clock,
  Crown,
  HardHat,
  Mail,
  Shield,
  Users,
  type LucideIcon,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import type { PublicTeamInvitationResponse } from "@/types/api"

interface InviteWorkspaceCardProps {
  invitation: PublicTeamInvitationResponse
}

interface RoleMetadata {
  label: string
  summary: string
  badgeClass: string
  Icon: LucideIcon
}

const ROLE_METADATA: Record<string, RoleMetadata> = {
  MANAGER: {
    label: "Gestor",
    summary:
      "Acesso completo a obras, catálogos, orçamentos, equipe e indicadores financeiros.",
    badgeClass:
      "bg-amber-500/15 text-amber-700 dark:text-amber-300 border-amber-500/30",
    Icon: Crown,
  },
  PROJECT_SUPERVISOR: {
    label: "Supervisor",
    summary:
      "Coordene obras, aprove medições em campo e elabore orçamentos com a equipe.",
    badgeClass:
      "bg-sky-500/15 text-sky-700 dark:text-sky-300 border-sky-500/30",
    Icon: Shield,
  },
  MEMBER: {
    label: "Membro",
    summary:
      "Registre medições em campo, consulte o catálogo de serviços e acompanhe obras.",
    badgeClass:
      "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border-emerald-500/30",
    Icon: HardHat,
  },
}

const DEFAULT_ROLE_META: RoleMetadata = {
  label: "Colaborador",
  summary:
    "Colabore em projetos, orçamentos e medições em tempo real com a equipe.",
  badgeClass: "bg-secondary text-secondary-foreground border-border",
  Icon: Users,
}

function getCompanyMonogram(name: string): string {
  const words = name
    .trim()
    .split(/\s+/)
    .filter((word) => word.length > 0)

  if (words.length === 0) return "MP"
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase()
  }
  return `${words[0][0]}${words[1][0]}`.toUpperCase()
}

function formatExpirationDate(expiresAt?: string): string | null {
  if (!expiresAt) return null
  const date = new Date(expiresAt)
  if (Number.isNaN(date.getTime())) return null
  return date.toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "short",
  })
}

export function InviteWorkspaceCard({ invitation }: InviteWorkspaceCardProps) {
  const roleMeta = ROLE_METADATA[invitation.role] ?? DEFAULT_ROLE_META
  const RoleIcon = roleMeta.Icon
  const monogram = getCompanyMonogram(invitation.companyName)
  const expiresLabel = formatExpirationDate(invitation.expiresAt)

  return (
    <section
      aria-label="Credenciais do convite"
      className="rounded-2xl border border-border/80 bg-muted/45 dark:bg-muted/25 p-4 shadow-2xs space-y-3"
    >
      <div className="flex items-start gap-3.5">
        <div
          aria-hidden="true"
          className="h-12 w-12 shrink-0 rounded-xl bg-gradient-to-br from-amber-500/20 via-primary/15 to-primary/5 border border-primary/30 text-primary font-display font-bold text-base tracking-tight flex items-center justify-center shadow-2xs"
        >
          {monogram}
        </div>

        <div className="min-w-0 flex-1 space-y-1.5">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
              Convite para o workspace
            </p>

            <Badge
              variant="outline"
              className={`shrink-0 gap-1.5 font-semibold px-2.5 py-0.5 ${roleMeta.badgeClass}`}
            >
              <RoleIcon className="h-3.5 w-3.5" strokeWidth={2} />
              <span>{invitation.roleLabel || roleMeta.label}</span>
            </Badge>
          </div>

          <h2 className="font-display text-base sm:text-lg font-bold text-foreground leading-snug break-words">
            {invitation.companyName}
          </h2>

          <p className="text-xs text-muted-foreground leading-relaxed">
            {roleMeta.summary}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1.5 pt-2.5 border-t border-border/60 text-xs text-muted-foreground">
        <span className="inline-flex items-center gap-1.5 min-w-0 max-w-full">
          <Mail className="h-3.5 w-3.5 shrink-0 text-primary/80" />
          <span className="truncate font-medium text-foreground/90">
            {invitation.invitedEmail}
          </span>
        </span>

        {expiresLabel && (
          <span className="inline-flex items-center gap-1 shrink-0 text-[11px] text-muted-foreground">
            <Clock className="h-3 w-3 shrink-0" />
            <span>Válido até {expiresLabel}</span>
          </span>
        )}
      </div>
    </section>
  )
}
