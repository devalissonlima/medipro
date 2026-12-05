import { DollarSign, UserCheck, Users } from "lucide-react"
import { KpiCard } from "@/components/shared/KpiCard"
import { formatCurrency } from "@/utils/calculations"

interface ClientMetricsProps {
  metrics: {
    totalClients: number
    totalBilled: number
    activeClientsCount: number
  }
  isLoading?: boolean
}

export function ClientMetrics({ metrics, isLoading = false }: ClientMetricsProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-3 gap-2.5 md:gap-4">
      <KpiCard
        loading={isLoading}
        label="Clientes na Carteira"
        value={metrics.totalClients}
        subtitle="Contratos e obras registradas"
        icon={Users}
        tone="default"
      />

      <KpiCard
        loading={isLoading}
        label="Clientes Ativos"
        value={metrics.activeClientsCount}
        subtitle="Disponíveis para novos vínculos"
        icon={UserCheck}
        tone="info"
        className="md:order-3"
      />

      <KpiCard
        loading={isLoading}
        label="Volume Faturado"
        value={
          <span className="text-emerald-700 dark:text-emerald-300">
            {formatCurrency(metrics.totalBilled)}
          </span>
        }
        subtitle="Soma consolidada em medições"
        icon={DollarSign}
        tone="success"
        className="border-emerald-500/30 col-span-2 md:col-span-1 md:order-2"
      />
    </div>
  )
}
