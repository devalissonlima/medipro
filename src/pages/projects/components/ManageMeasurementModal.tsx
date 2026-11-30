import React, { useEffect, useState } from "react"
import {
  AlertTriangle,
  Building2,
  Calendar,
  CheckCircle2,
  RotateCcw,
  ShieldCheck,
  XCircle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useMeasurementDetail } from "@/hooks/api/useMeasurements"
import type { Measurement } from "@/types/measurement"
import { formatCurrency } from "@/utils/calculations"
import { MeasurementStatusBadge } from "@/pages/measurements/components/MeasurementStatusBadge"

export type ManageMeasurementAction = "approve" | "rework" | "reject"

interface ManageMeasurementModalProps {
  isOpen: boolean
  measurement: Measurement | null
  onClose: () => void
  onConfirmAction: (
    measurementId: string,
    action: ManageMeasurementAction,
    note?: string
  ) => Promise<{ success: boolean; error?: string }>
}

export const ManageMeasurementModal: React.FC<ManageMeasurementModalProps> = ({
  isOpen,
  measurement,
  onClose,
  onConfirmAction,
}) => {
  const [selectedAction, setSelectedAction] =
    useState<ManageMeasurementAction | null>(null)
  const [reworkNote, setReworkNote] = useState("")
  const [rejectReason, setRejectReason] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const { data: detail, isLoading: isLoadingDetail } = useMeasurementDetail(
    isOpen && measurement ? measurement.id : null
  )

  useEffect(() => {
    if (isOpen) {
      setSelectedAction(null)
      setReworkNote("")
      setRejectReason("")
      setError(null)
      setIsSubmitting(false)
    }
  }, [isOpen, measurement?.id])

  if (!measurement) return null

  const pendingAuditCount =
    detail?.items.filter((i) => i.auditStatus === "pending").length ?? 0

  const handleConfirmAction = async () => {
    if (!selectedAction || isSubmitting) return

    if (selectedAction === "rework" && !reworkNote.trim()) {
      setError("Por favor, descreva os ajustes necessários para o colaborador.")
      return
    }

    setError(null)
    setIsSubmitting(true)
    const note =
      selectedAction === "rework"
        ? reworkNote.trim()
        : selectedAction === "reject"
          ? rejectReason.trim() || "Rejeitada na conferência"
          : undefined

    const res = await onConfirmAction(measurement.id, selectedAction, note)
    setIsSubmitting(false)

    if (res.success) {
      onClose()
    } else if (res.error) {
      setError(res.error)
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-lg bg-white">
        <DialogHeader>
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/15 text-amber-600">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <DialogTitle>Gerenciar & Conferir Medição</DialogTitle>
              <DialogDescription>
                Escolha a ação para concluir a avaliação deste lançamento de
                campo.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        <div className="space-y-4">
          {/* Card Resumo da Medição */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 space-y-2">
            <div className="flex items-start justify-between gap-2">
              <div>
                <h4 className="text-sm font-bold text-slate-900 leading-snug">
                  {measurement.title}
                </h4>
                <div className="flex flex-wrap items-center gap-2 mt-1 text-xs text-slate-500">
                  <span className="flex items-center gap-1 font-medium text-slate-700">
                    <Building2 className="h-3 w-3 text-slate-400" />
                    {measurement.collaboratorName || "Profissional da Obra"}
                  </span>
                  <span>•</span>
                  <span className="flex items-center gap-1">
                    <Calendar className="h-3 w-3 text-slate-400" />
                    {measurement.date}
                  </span>
                </div>
              </div>
              <MeasurementStatusBadge status={measurement.status} />
            </div>

            {isLoadingDetail ? (
              <Skeleton className="h-5 w-48" />
            ) : (
              pendingAuditCount > 0 && (
                <div className="flex items-center gap-1.5 pt-1">
                  <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-[10px] font-semibold">
                    {pendingAuditCount}{" "}
                    {pendingAuditCount === 1
                      ? "item excedente/extra pendente de auditoria"
                      : "itens excedentes/extras pendentes de auditoria"}
                  </Badge>
                </div>
              )
            )}

            <div className="pt-2 border-t border-slate-200 space-y-1 text-xs">
              <div className="flex items-baseline justify-between">
                <span className="text-slate-500 font-medium">
                  Valor Total da Medição:
                </span>
                <span className="text-base font-bold text-slate-900 font-mono">
                  {formatCurrency(measurement.grandTotal)}
                </span>
              </div>
            </div>
          </div>

          {/* Seleção de Ação */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Selecione a Ação Desejada:
            </label>

            <div className="grid grid-cols-3 gap-2">
              <Button
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => {
                  setSelectedAction("approve")
                  setError(null)
                }}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                  selectedAction === "approve"
                    ? "border-emerald-500 bg-emerald-50/80 text-emerald-900 ring-2 ring-emerald-500/20"
                    : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                }`}
              >
                <CheckCircle2
                  className={`h-5 w-5 ${
                    selectedAction === "approve"
                      ? "text-emerald-600"
                      : "text-slate-400"
                  }`}
                />
                <span className="text-xs font-bold">Aprovar</span>
              </Button>

              <Button
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => {
                  setSelectedAction("rework")
                  setError(null)
                }}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                  selectedAction === "rework"
                    ? "border-orange-500 bg-orange-50/80 text-orange-900 ring-2 ring-orange-500/20"
                    : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                }`}
              >
                <RotateCcw
                  className={`h-5 w-5 ${
                    selectedAction === "rework"
                      ? "text-orange-600"
                      : "text-slate-400"
                  }`}
                />
                <span className="text-xs font-bold">Pedir Ajuste</span>
              </Button>

              <Button
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => {
                  setSelectedAction("reject")
                  setError(null)
                }}
                className={`p-3 rounded-xl border text-center transition-all flex flex-col items-center justify-center gap-1.5 ${
                  selectedAction === "reject"
                    ? "border-rose-500 bg-rose-50/80 text-rose-900 ring-2 ring-rose-500/20"
                    : "border-slate-200 bg-white hover:bg-slate-50 text-slate-700"
                }`}
              >
                <XCircle
                  className={`h-5 w-5 ${
                    selectedAction === "reject"
                      ? "text-rose-600"
                      : "text-slate-400"
                  }`}
                />
                <span className="text-xs font-bold">Rejeitar</span>
              </Button>
            </div>
          </div>

          {selectedAction === "approve" && (
            <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-xs text-emerald-900 space-y-1 animate-in fade-in duration-150">
              <span className="font-bold flex items-center gap-1.5 text-emerald-800">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                Liquidação e Aprovação Financeira
              </span>
              <p className="text-emerald-800/90 leading-relaxed">
                Ao confirmar, a medição no valor de{" "}
                <strong>{formatCurrency(measurement.grandTotal)}</strong> será
                marcada como <strong>Aprovada</strong>
                {pendingAuditCount > 0
                  ? " (incluindo os itens excedentes/extras pendentes)"
                  : ""}
                .
              </p>
            </div>
          )}

          {selectedAction === "rework" && (
            <div className="space-y-2 animate-in fade-in duration-150">
              <label className="text-xs font-bold text-orange-900 flex items-center gap-1">
                <AlertTriangle className="h-3.5 w-3.5 text-orange-600" />
                Instruções de Ajuste para o Colaborador: *
              </label>
              <Textarea
                placeholder="Descreva exatamente o que deve ser conferido ou alterado..."
                value={reworkNote}
                onChange={(e) => {
                  setReworkNote(e.target.value)
                  setError(null)
                }}
                className="text-xs min-h-[90px] bg-white border-slate-300 focus:border-orange-500"
              />
              <p className="text-[11px] text-slate-500">
                O colaborador verá esta instrução e a medição ficará liberada
                para edição.
              </p>
            </div>
          )}

          {selectedAction === "reject" && (
            <div className="space-y-2 animate-in fade-in duration-150">
              <label className="text-xs font-bold text-rose-900 flex items-center gap-1">
                <XCircle className="h-3.5 w-3.5 text-rose-600" />
                Motivo da Rejeição (opcional):
              </label>
              <Textarea
                placeholder="Informe o motivo da recusa desta medição..."
                value={rejectReason}
                onChange={(e) => setRejectReason(e.target.value)}
                className="text-xs min-h-[80px] bg-white border-slate-300 focus:border-rose-500"
              />
              <p className="text-[11px] text-slate-500">
                A medição será arquivada como Rejeitada e seus valores não serão
                computados na obra.
              </p>
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-rose-50 p-2.5 text-xs text-rose-700 border border-rose-200">
              {error}
            </div>
          )}
        </div>

        <DialogFooter className="gap-2 sm:gap-2 border-t border-slate-100 pt-3">
          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            onClick={onClose}
            className="text-xs h-9"
          >
            Cancelar
          </Button>

          <Button
            type="button"
            disabled={!selectedAction || isSubmitting}
            onClick={handleConfirmAction}
            className={`text-xs h-9 font-semibold gap-1.5 text-white ${
              selectedAction === "approve"
                ? "bg-emerald-600 hover:bg-emerald-700"
                : selectedAction === "rework"
                  ? "bg-orange-600 hover:bg-orange-700"
                  : selectedAction === "reject"
                    ? "bg-rose-600 hover:bg-rose-700"
                    : "bg-slate-900 hover:bg-slate-800"
            }`}
          >
            {isSubmitting ? (
              "Processando..."
            ) : selectedAction === "approve" ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" />
                Confirmar Aprovação
              </>
            ) : selectedAction === "rework" ? (
              <>
                <RotateCcw className="h-3.5 w-3.5" />
                Solicitar Ajuste
              </>
            ) : selectedAction === "reject" ? (
              <>
                <XCircle className="h-3.5 w-3.5" />
                Confirmar Rejeição
              </>
            ) : (
              "Escolha uma Ação"
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
