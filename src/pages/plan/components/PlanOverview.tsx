import {
  Briefcase,
  CheckCircle2,
  CreditCard,
  ShieldCheck,
  Users,
} from "lucide-react"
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
      <Card className="border-amber-200/80 bg-gradient-to-r from-amber-500/10 via-amber-500/5 to-transparent">
        <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              <Badge className="bg-amber-500 text-slate-950 font-bold hover:bg-amber-400">
                {entitlement?.planName || "Plano Ativo"}
              </Badge>
              {entitlement?.planCode && (
                <Badge
                  variant="outline"
                  className="font-mono text-[11px] bg-white border-slate-300 text-slate-700"
                >
                  {entitlement.planCode}
                </Badge>
              )}
              <Badge
                variant="outline"
                className="text-emerald-700 bg-emerald-50 border-emerald-300"
              >
                {entitlement?.status === "active" || !entitlement
                  ? "Ativo"
                  : entitlement.status}
              </Badge>
            </div>
            <CardTitle className="text-2xl text-slate-900 pt-1">
              {tenantName}
            </CardTitle>
            <CardDescription className="text-slate-600 text-xs">
              Tipo de workspace:{" "}
              <strong>
                {tenantType === "solo"
                  ? "Autônomo Individual (SOLO)"
                  : "Empresa / Construtora"}
              </strong>
              {entitlement?.validUntil
                ? ` · Válido até ${new Date(entitlement.validUntil).toLocaleDateString("pt-BR")}`
                : ""}
            </CardDescription>
          </div>
          <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500/15 text-amber-700 border border-amber-300 shrink-0">
            <CreditCard className="h-6 w-6" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-6 pt-3 border-t border-amber-200/40 text-xs text-slate-700">
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>Até {maxSeats} licenças de equipe</span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>
                {maxProjects > 0
                  ? `Até ${maxProjects} obras ativas simultâneas`
                  : "Projetos conforme contratação"}
              </span>
            </div>
            <div className="flex items-center gap-1.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <span>
                Até {entitlement?.maxMembersPerProject ?? 0} membros por projeto
              </span>
            </div>
          </div>
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-slate-200/90 bg-white shadow-2xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Licenças de Equipe
              </span>
              <Users className="h-4 w-4 text-amber-600" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">
                {usedSeats} / {maxSeats}
              </span>
              <span className="text-xs font-mono text-slate-500">
                {seatsPercent}%
              </span>
            </div>
            <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
              <div
                className="h-full rounded-full bg-amber-500"
                style={{ width: `${seatsPercent}%` }}
              />
            </div>
            <p className="text-[11px] text-slate-500">
              {usage?.activeMembersCount ?? 0} ativos ·{" "}
              {usage?.invitedMembersCount ?? 0} convites pendentes
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 bg-white shadow-2xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Obras Ativas
              </span>
              <Briefcase className="h-4 w-4 text-blue-600" />
            </div>
            <div className="flex items-baseline justify-between">
              <span className="text-2xl font-bold text-slate-900">
                {activeProjects}
                {maxProjects > 0 ? ` / ${maxProjects}` : ""}
              </span>
              {maxProjects > 0 && (
                <span className="text-xs font-mono text-slate-500">
                  {projectsPercent}%
                </span>
              )}
            </div>
            {maxProjects > 0 && (
              <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                <div
                  className="h-full rounded-full bg-blue-600"
                  style={{ width: `${projectsPercent}%` }}
                />
              </div>
            )}
            <p className="text-[11px] text-slate-500">
              Total de obras atualmente em andamento no workspace
            </p>
          </CardContent>
        </Card>

        <Card className="border-slate-200/90 bg-white shadow-2xs">
          <CardContent className="p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                Limite por Obra
              </span>
              <ShieldCheck className="h-4 w-4 text-emerald-600" />
            </div>
            <span className="text-2xl font-bold text-slate-900 block">
              {entitlement?.maxMembersPerProject ?? 0} membros
            </span>
            <p className="text-[11px] text-slate-500">
              Quantidade máxima de colaboradores alocados em uma mesma obra.
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
