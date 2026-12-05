import { AlertTriangle, CheckCircle2, Clock, Users } from "lucide-react"
import { KpiCard } from "@/components/shared/KpiCard"
import type { DashboardMetricsData } from "@/types/dashboard"
import { formatCurrency } from "@/utils/calculations"

interface DashboardMetricsProps {
  metrics: DashboardMetricsData
}

export function DashboardMetrics({ metrics }: DashboardMetricsProps) {
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5 md:gap-4">
      <KpiCard
        label="Total a Pagar (Pendente)"
        value={
          <span className="font-mono text-amber-700 dark:text-amber-300">
            {formatCurrency(metrics.totalPendingAmount)}
          </span>
        }
        subtitle={`${metrics.pendingCount} medições aguardando conferência`}
        icon={Clock}
        tone="warning"
        className="border-amber-500/30"
      />

      <KpiCard
        label="Total Liquidado / Aprovado"
        value={
          <span className="font-mono text-emerald-700 dark:text-emerald-300">
            {formatCurrency(metrics.totalApprovedAmount)}
          </span>
        }
        subtitle="Valores validados no período"
        icon={CheckCircle2}
        tone="success"
        className="border-emerald-500/30"
      />

      <KpiCard
        label="Aguardando Decisão"
        value={metrics.pendingCount}
        subtitle="Fluxo de auditoria sem papel"
        icon={AlertTriangle}
        tone="primary"
      />

      <KpiCard
        label="Colaboradores Ativos"
        value={metrics.activeMembersCount}
        subtitle="Profissionais com lançamentos"
        icon={Users}
        tone="info"
      />
    </div>
  )
}
