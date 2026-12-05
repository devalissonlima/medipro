import React from "react"
import {
  AlertTriangle,
  CheckCircle2,
  FileSpreadsheet,
  TrendingUp,
} from "lucide-react"
import { KpiCard } from "@/components/shared/KpiCard"
import type { DailyPulseSummary } from "@/types/activity"
import { formatCurrency } from "@/utils/calculations"

interface DailyPulseCardsProps {
  summary: DailyPulseSummary
  isLoading?: boolean
}

export const DailyPulseCards: React.FC<DailyPulseCardsProps> = ({
  summary,
  isLoading = false,
}) => {
  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Resumo das Últimas 24h
        </h2>
        <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <TrendingUp
            className="h-3.5 w-3.5 text-emerald-500"
            strokeWidth={1.75}
          />
          <span>Atualizado via API</span>
        </span>
      </div>

      <div className="grid grid-cols-2 gap-2.5 md:gap-4 md:grid-cols-3">
        <KpiCard
          loading={isLoading}
          label="Geradas (24h)"
          icon={FileSpreadsheet}
          tone="info"
          value={
            <span className="flex items-baseline gap-2">
              <span>{summary.createdCount24h}</span>
              <span className="text-xs font-medium text-muted-foreground font-sans">
                {summary.createdCount24h === 1 ? "medição" : "medições"}
              </span>
            </span>
          }
          subtitle={
            summary.createdAmount24h !== null ? (
              <span className="font-medium text-sky-700 dark:text-sky-300">
                {formatCurrency(summary.createdAmount24h)} {summary.amountLabel}
              </span>
            ) : (
              "Escopo técnico em acompanhamento"
            )
          }
        />

        <KpiCard
          loading={isLoading}
          label="Aprovadas (24h)"
          icon={CheckCircle2}
          tone="success"
          value={
            <span className="flex items-baseline gap-2">
              <span>{summary.approvedCount24h}</span>
              <span className="text-xs font-medium text-muted-foreground font-sans">
                {summary.approvedCount24h === 1 ? "aprovada" : "aprovadas"}
              </span>
            </span>
          }
          subtitle={
            summary.approvedAmount24h !== null ? (
              <span className="font-medium text-emerald-700 dark:text-emerald-300">
                {formatCurrency(summary.approvedAmount24h)} liquidados
              </span>
            ) : (
              "Valores restritos ao gestor"
            )
          }
        />

        <KpiCard
          loading={isLoading}
          label="Atenção / Ajustes"
          icon={AlertTriangle}
          tone={summary.attentionCount > 0 ? "warning" : "default"}
          className={
            summary.attentionCount > 0
              ? "border-amber-500/40 col-span-2 md:col-span-1"
              : "col-span-2 md:col-span-1"
          }
          value={
            <span className="flex items-baseline gap-2">
              <span
                className={
                  summary.attentionCount > 0
                    ? "text-amber-700 dark:text-amber-300"
                    : "text-foreground"
                }
              >
                {summary.attentionCount}
              </span>
              <span className="text-xs font-medium text-muted-foreground font-sans">
                {summary.attentionCount === 1 ? "pendência" : "pendências"}
              </span>
            </span>
          }
          subtitle={
            summary.attentionCount > 0
              ? "Necessitam revisão ou ajuste de campo"
              : "Nenhum ajuste pendente"
          }
        />
      </div>
    </div>
  )
}
