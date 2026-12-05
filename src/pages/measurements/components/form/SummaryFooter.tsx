import { useState } from "react"
import { Check, ChevronDown, ChevronUp, FileText } from "lucide-react"
import { Button } from "@/components/ui/button"
import { formatCurrency } from "@/utils/calculations"

interface SummaryFooterProps {
  servicesTotal: number
  laborTotal?: number
  materialTotal?: number
  subcontractTotal?: number
  inScopeTotal?: number
  auditPendingTotal?: number
  costsTotal?: number
  showCostsTotal?: boolean
  itemsLabel?: string
  totalLabel?: string
  finalizeLabel?: string
  draftLabel?: string
  hideFinalize?: boolean
  canSaveDraft?: boolean
  canFinalize?: boolean
  grandTotal: number
  isSubmitting: boolean
  onSaveDraft: () => void
  onFinalize: () => void
}

export function SummaryFooter({
  servicesTotal,
  laborTotal = 0,
  materialTotal = 0,
  subcontractTotal = 0,
  inScopeTotal,
  auditPendingTotal = 0,
  costsTotal = 0,
  showCostsTotal = true,
  itemsLabel = "Itens / Serviços:",
  totalLabel = "VALOR TOTAL DA MEDIÇÃO:",
  finalizeLabel = "Finalizar e Enviar",
  draftLabel = "Salvar Rascunho",
  hideFinalize = false,
  canSaveDraft = true,
  canFinalize = true,
  grandTotal,
  isSubmitting,
  onSaveDraft,
  onFinalize,
}: SummaryFooterProps) {
  const [showBreakdownMobile, setShowBreakdownMobile] = useState(false)
  const hasNatureBreakdown =
    laborTotal > 0 || materialTotal > 0 || subcontractTotal > 0
  const hasMobileDetails =
    hasNatureBreakdown || auditPendingTotal > 0 || showCostsTotal

  return (
    <div className="sticky bottom-0 z-20 w-full border-t border-border bg-card/95 backdrop-blur-md px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] md:px-8 md:py-3.5 shadow-elevated transition-all">
      <div className="max-w-7xl mx-auto flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 md:gap-4">
        {/* Resumo Compacto Mobile (< 768px) */}
        <div className="md:hidden space-y-2">
          <div className="flex items-center justify-between gap-2">
            <div>
              <span className="text-[10px] font-bold text-emerald-700 dark:text-emerald-300 uppercase tracking-wider block">
                {totalLabel}
              </span>
              <span className="text-xl font-black text-emerald-600 dark:text-emerald-400 font-mono tracking-tight tabular-nums">
                {formatCurrency(grandTotal)}
              </span>
            </div>

            {hasMobileDetails && (
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setShowBreakdownMobile((v) => !v)}
                className="min-h-10 text-xs text-muted-foreground hover:text-foreground gap-1 px-2.5"
              >
                <span>{showBreakdownMobile ? "Ocultar detalhes" : "Ver detalhes"}</span>
                {showBreakdownMobile ? (
                  <ChevronUp className="h-3.5 w-3.5" />
                ) : (
                  <ChevronDown className="h-3.5 w-3.5" />
                )}
              </Button>
            )}
          </div>

          {showBreakdownMobile && (
            <div className="rounded-xl border border-border bg-muted/40 p-2.5 space-y-1.5 text-[11px] font-mono animate-in fade-in duration-150">
              <div className="flex items-center justify-between">
                <span className="text-muted-foreground">{itemsLabel}</span>
                <span className="font-bold text-foreground tabular-nums">
                  {formatCurrency(servicesTotal)}
                </span>
              </div>
              {showCostsTotal && (
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Despesas / Campo:</span>
                  <span className="font-bold text-foreground tabular-nums">
                    {formatCurrency(costsTotal)}
                  </span>
                </div>
              )}
              {hasNatureBreakdown && (
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 border-t border-border/60">
                  <span className="text-blue-700 dark:text-blue-300 font-semibold">
                    MO: {formatCurrency(laborTotal)}
                  </span>
                  <span className="text-amber-800 dark:text-amber-300 font-semibold">
                    Mat: {formatCurrency(materialTotal)}
                  </span>
                  <span className="text-purple-700 dark:text-purple-300 font-semibold">
                    Ajud: {formatCurrency(subcontractTotal)}
                  </span>
                </div>
              )}
              {auditPendingTotal > 0 && (
                <div className="flex items-center justify-between pt-1 border-t border-amber-500/30 text-amber-800 dark:text-amber-300">
                  <span>Em Auditoria (Extras):</span>
                  <span className="font-bold tabular-nums">
                    {formatCurrency(auditPendingTotal)}
                  </span>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Totalizadores em tempo real Desktop/Tablet (md:+) */}
        <div className="hidden md:flex flex-wrap items-baseline gap-4 sm:gap-5">
          {/* Subtotal Serviços */}
          <div className="space-y-0.5">
            <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
              {itemsLabel}
            </span>
            <span className="text-sm font-bold text-slate-800 font-mono">
              {formatCurrency(servicesTotal)}
            </span>
          </div>

          {/* Quebra de totais por natureza */}
          {hasNatureBreakdown && (
            <div className="flex flex-wrap items-center gap-2.5 bg-slate-50 px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-mono">
              <span className="text-blue-700 font-semibold">
                Mão de Obra: {formatCurrency(laborTotal)}
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-amber-800 font-semibold">
                Materiais: {formatCurrency(materialTotal)}
              </span>
              <span className="text-slate-300">|</span>
              <span className="text-purple-700 font-semibold">
                Ajudantes: {formatCurrency(subcontractTotal)}
              </span>
            </div>
          )}

          {/* Destaque de Separação: No Escopo vs. Excedente em Auditoria */}
          {auditPendingTotal > 0 && (
            <div className="flex items-center gap-3 bg-amber-50/80 px-2.5 py-1 rounded-lg border border-amber-200 text-xs font-mono">
              <div>
                <span className="text-[10px] text-slate-500 block">No Escopo:</span>
                <span className="font-bold text-slate-800">
                  {formatCurrency(inScopeTotal ?? servicesTotal - auditPendingTotal)}
                </span>
              </div>
              <span className="text-slate-300">|</span>
              <div>
                <span className="text-[10px] text-amber-700 font-semibold block">
                  Em Auditoria:
                </span>
                <span className="font-bold text-amber-900">
                  {formatCurrency(auditPendingTotal)}
                </span>
              </div>
            </div>
          )}

          {/* Subtotal Despesas */}
          {showCostsTotal && (
            <>
              <span className="text-slate-300 hidden sm:inline">+</span>
              <div className="space-y-0.5">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider block">
                  Despesas / Campo:
                </span>
                <span className="text-sm font-bold text-slate-800 font-mono">
                  {formatCurrency(costsTotal)}
                </span>
              </div>
            </>
          )}

          <span className="text-slate-300 hidden sm:inline">=</span>

          {/* TOTAL GERAL */}
          <div className="space-y-0.5 pl-2 sm:pl-4 border-l border-slate-200">
            <span className="text-[11px] font-black text-emerald-800 uppercase tracking-wider block">
              {totalLabel}
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl sm:text-3xl font-black text-emerald-600 font-mono tracking-tight">
                {formatCurrency(grandTotal)}
              </span>
            </div>
          </div>
        </div>

        {/* Ações */}
        <div
          className={`grid gap-2 md:flex md:items-center md:gap-2.5 md:justify-end ${
            hideFinalize ? "grid-cols-1" : "grid-cols-2"
          }`}
        >
          {/* Botão Secundário: Finalizar e Enviar */}
          {!hideFinalize && (
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting || !canFinalize}
              onClick={onFinalize}
              className="w-full min-h-11 md:w-auto md:min-h-0 md:h-10 text-xs px-3 md:px-4 border-slate-300 text-slate-700 hover:bg-slate-100 hover:text-slate-900 font-semibold gap-1.5 md:gap-2"
            >
              {isSubmitting ? (
                <span>Processando...</span>
              ) : (
                <>
                  <Check className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span className="truncate">{finalizeLabel}</span>
                </>
              )}
            </Button>
          )}

          {/* Botão Primário: Salvar Rascunho */}
          <Button
            type="button"
            disabled={isSubmitting || !canSaveDraft}
            onClick={onSaveDraft}
            className="w-full min-h-11 md:w-auto md:min-h-0 md:h-10 text-xs px-3 md:px-5 font-bold shadow-md gap-1.5 md:gap-2"
          >
            <FileText className="h-4 w-4 shrink-0" />
            <span className="truncate">{draftLabel}</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
