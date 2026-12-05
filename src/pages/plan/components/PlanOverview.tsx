import {
  Briefcase,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Users,
} from "lucide-react"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Badge } from "@/components/ui/badge"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { usePlanData } from "../hooks/usePlanData"

export function PlanOverview() {
  const { isLoading, tenantName, tenantType, entitlement, usage } = usePlanData()

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-44 w-full rounded-xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
          <Skeleton className="h-32 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  const maxSeats = entitlement?.maxTeamLicenses ?? 1
  const usedSeats = usage?.occupiedTeamSeatsCount ?? 0
  const seatsPercent =
    maxSeats > 0 ? Math.min(100, Math.round((usedSeats / maxSeats) * 100)) : 0

  const maxProjects = entitlement?.maxActiveProjects ?? 0
  const activeProjects = usage?.activeProjectsCount ?? 0
  const projectsPercent =
    maxProjects > 0
      ? Math.min(100, Math.round((activeProjects / maxProjects) * 100))
      : 0

  return (
    <div className="space-y-6">
      <Card className="border-primary/30 bg-gradient-to-r from-primary/10 via-primary/5 to-card">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-primary text-primary-foreground font-bold">
                {entitlement?.planName || "Plano Ativo"}
              </Badge>
              {entitlement?.planCode && (
                <Badge
                  variant="outline"
                  className="font-mono text-[11px] bg-card border-border text-foreground"
                >
                  {entitlement.planCode}
                </Badge>
              )}
              <StatusBadge status={entitlement?.status || "active"} size="sm" />
            </div>
            <CardTitle className="font-display text-2xl text-foreground pt-1">
              {tenantName}
            </CardTitle>
            <CardDescription className="text-muted-foreground text-xs">
              Tipo de workspace:{" "}
              <strong className="text-foreground">
                {tenantType === "solo"
                  ? "Autônomo Individual (SOLO)"
                  : "Empresa / Construtora"}
              </strong>
              {entitlement?.validUntil
                ? ` · Válido até ${new Date(entitlement.validUntil).toLocaleDateString("pt-BR")}`
                : ""}
            </CardDescription>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/15 text-primary border border-primary/30 shrink-0">
            <CreditCard className="h-6 w-6" strokeWidth={1.75} />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-6 pt-3 border-t border-primary/20 text-xs text-foreground/90 tabular-nums">
            <div className="flex items-center gap-1.5">
              <CheckCircle2
                className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                strokeWidth={1.75}
              />
              <span>Até {maxSeats} licenças de equipe</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2
                className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                strokeWidth={1.75}
              />
              <span>
                {maxProjects > 0
                  ? `Até ${maxProjects} obras ativas simultâneas`
                  : "Projetos conforme contratação"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2
                className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                strokeWidth={1.75}
              />
              <span>
                Até {entitlement?.maxMembersPerProject ?? 0} membros por projeto
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-border bg-card shadow-card">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Licenças de Equipe
              </span>
              <Users className="h-4 w-4 text-primary" strokeWidth={1.75} />
            </div>
            <div className="flex items-baseline justify-between tabular-nums">
              <span className="font-display text-2xl font-bold text-foreground">
                {usedSeats} / {maxSeats}
              </span>
              <span className="text-xs font-mono text-muted-foreground">
                {seatsPercent}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
              <div
                className="h-full rounded-full bg-primary transition-all"
                style={{ width: `${seatsPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-muted-foreground tabular-nums">
              {usage?.activeMembersCount ?? 0} ativos ·{" "}
              {usage?.invitedMembersCount ?? 0} convites pendentes
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-card">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Obras Ativas
              </span>
              <Briefcase
                className="h-4 w-4 text-sky-600 dark:text-sky-400"
                strokeWidth={1.75}
              />
            </div>
            <div className="flex items-baseline justify-between tabular-nums">
              <span className="font-display text-2xl font-bold text-foreground">
                {activeProjects}
                {maxProjects > 0 ? ` / ${maxProjects}` : ""}
              </span>
              {maxProjects > 0 && (
                <span className="text-xs font-mono text-muted-foreground">
                  {projectsPercent}%
                </span>
              )}
            </div>
            {maxProjects > 0 && (
              <div className="h-2 w-full rounded-full bg-muted overflow-hidden">
                <div
                  className="h-full rounded-full bg-sky-500 transition-all"
                  style={{ width: `${projectsPercent}%` }}
                />
              </div>
            )}
            <p className="text-[11px] text-muted-foreground">
              Total de obras atualmente em andamento no workspace
            </p>
          </CardContent>
        </Card>

        <Card className="border-border bg-card shadow-card">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider">
                Limite por Obra
              </span>
              <ShieldCheck
                className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                strokeWidth={1.75}
              />
            </div>
            <span className="font-display text-2xl font-bold text-foreground block tabular-nums">
              {entitlement?.maxMembersPerProject ?? 0} membros
            </span>
            <p className="text-[11px] text-muted-foreground">
              Quantidade máxima de colaboradores alocados em uma mesma obra.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
