import React, { useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  Car,
  Check,
  CheckCircle2,
  FileText,
  Hotel,
  RotateCcw,
  ShieldCheck,
  Utensils,
  Wrench,
  X,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Skeleton } from "@/components/ui/skeleton"
import { useMeasurementDetail } from "@/hooks/api/useMeasurements"
import { useCurrentTenant } from "@/hooks/api/useTenancy"
import { useAuthStore } from "@/stores/authStore"
import {
  EXCEEDED_REASON_LABELS,
  type AuditStatus,
  type Measurement,
} from "@/types/measurement"
import { formatCurrency } from "@/utils/calculations"
import {
  isMeasurementPendingStatus,
  isMeasurementRevisionStatus,
  mapMeasurementDetailToView,
} from "@/utils/measurementMappers"

interface MeasurementDetailViewProps {
  measurement: Measurement
  onApprove: (
    id: string,
    itemDecisions?: Record<string, "approved" | "rejected" | undefined>
  ) => void
  onRequestRework: (id: string) => void
  onManage?: (measurement: Measurement) => void
  readOnly?: boolean
  headerActions?: React.ReactNode
}

export function MeasurementDetailView({
  measurement,
  onApprove,
  onRequestRework,
  onManage,
  readOnly = false,
  headerActions,
}: MeasurementDetailViewProps) {
  const user = useAuthStore((s) => s.user)
  const { data: currentTenant } = useCurrentTenant()

  const needsHydration =
    measurement.items.length === 0 && (measurement.itemsCount ?? 0) > 0
  const { data: detail, isLoading } = useMeasurementDetail(
    needsHydration ? measurement.id : null
  )

  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null)
  const [itemAuditDecisions, setItemAuditDecisions] = useState<
    Record<string, "approved" | "rejected" | undefined>
  >({})

  if (needsHydration && isLoading) {
    return (
      <div className="bg-slate-50/90 border-t border-slate-200/90 p-4 sm:p-6 space-y-3">
        <Skeleton className="h-6 w-48" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    )
  }

  const resolvedMeasurement = detail
    ? mapMeasurementDetailToView(detail)
    : measurement

  const isPending = isMeasurementPendingStatus(resolvedMeasurement.status)
  const isRevision = isMeasurementRevisionStatus(resolvedMeasurement.status)
  const canAudit =
    !readOnly &&
    isPending &&
    (user?.role === "MANAGER" ||
      user?.role === "PROJECT_SUPERVISOR" ||
      user?.role === "MASTER")

  const effectiveSignatureUrl =
    resolvedMeasurement.signatureUrl || currentTenant?.settings?.signatureUrl
  const effectiveSignatureName =
    resolvedMeasurement.signatureName ||
    currentTenant?.settings?.signerName ||
    resolvedMeasurement.collaboratorName ||
    user?.name ||
    "Profissional Responsável"

  return (
    <div className="bg-slate-50/90 border-t border-slate-200/90 p-4 sm:p-6 space-y-5 animate-in fade-in duration-200">
      {isRevision && resolvedMeasurement.reworkNote && (
        <div className="flex items-start gap-2.5 rounded-xl border border-orange-200 bg-orange-50/80 p-3 text-xs text-orange-900">
          <AlertCircle className="h-4 w-4 text-orange-600 shrink-0 mt-0.5" />
          <div>
            <span className="font-bold block">
              Observação de Revisão Enviada:
            </span>
            <p className="mt-0.5 text-orange-800">
              {resolvedMeasurement.reworkNote}
            </p>
          </div>
        </div>
      )}

      {headerActions && (
        <div className="flex items-center justify-end">{headerActions}</div>
      )}

      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
            <FileText className="h-3.5 w-3.5 text-slate-400" />
            Serviços Executados ({resolvedMeasurement.items.length})
          </h4>
          <div className="text-right">
            <span className="text-xs font-semibold text-slate-600 font-mono block">
              Subtotal Serviços:{" "}
              {formatCurrency(resolvedMeasurement.servicesTotal)}
            </span>
          </div>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-600 font-semibold">
              <tr>
                <th className="p-3">Serviço Cadastrado</th>
                <th className="p-3">Material Trabalhado</th>
                <th className="p-3 text-center">Medida / Qtd</th>
                <th className="p-3 text-right">Unitário</th>
                <th className="p-3 text-right">Subtotal</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {resolvedMeasurement.items.map((item) => {
                const hasAuditAlert = item.isExceeded || item.isOutOfScope
                const effectiveAuditStatus: AuditStatus =
                  itemAuditDecisions[item.id] ?? item.auditStatus

                return (
                  <React.Fragment key={item.id}>
                    <tr
                      className={`hover:bg-slate-50/50 transition-colors ${
                        hasAuditAlert ? "bg-amber-50/30" : ""
                      }`}
                    >
                      <td className="p-3 font-medium text-slate-900">
                        <div className="flex flex-col gap-1">
                          <span className="font-semibold">
                            {item.serviceName}
                          </span>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {item.isOutOfScope ? (
                              <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-[10px] font-bold uppercase">
                                Fora de Escopo
                              </Badge>
                            ) : item.projectScopeItemId && !item.masterServiceId ? (
                              <Badge
                                variant="outline"
                                className="bg-indigo-50 text-indigo-700 border-indigo-200 text-[10px] font-semibold"
                              >
                                Item Avulso do Projeto
                              </Badge>
                            ) : item.projectScopeItemId && item.masterServiceId ? (
                              <Badge
                                variant="outline"
                                className="bg-blue-50 text-blue-700 border-blue-200 text-[10px] font-semibold"
                              >
                                Escopo (Catálogo)
                              </Badge>
                            ) : null}
                            {item.isExceeded && item.exceededQuantity ? (
                              <Badge className="bg-orange-100 text-orange-900 border-orange-300 text-[10px] font-bold">
                                Excedente: +{item.exceededQuantity.toFixed(2)}{" "}
                                {item.unit}
                              </Badge>
                            ) : null}
                          </div>
                        </div>
                      </td>
                      <td className="p-3 text-slate-600">
                        {item.materialName ? (
                          <span className="inline-flex items-center rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-800">
                            {item.materialName}
                          </span>
                        ) : (
                          <span className="text-slate-400 italic">
                            Padrão de obra
                          </span>
                        )}
                      </td>
                      <td className="p-3 text-center font-mono font-semibold text-slate-800">
                        {item.quantity} {item.unit}
                      </td>
                      <td className="p-3 text-right font-mono text-slate-700">
                        <span>{formatCurrency(item.unitPrice)}</span>
                        {item.contractedUnitPrice != null &&
                          (!item.masterServiceId ||
                            Math.abs(item.contractedUnitPrice - item.unitPrice) >
                              0.005) && (
                            <span className="block text-[10px] text-slate-400">
                              Contratado: {formatCurrency(item.contractedUnitPrice)}
                            </span>
                          )}
                      </td>
                      <td className="p-3 text-right font-mono font-bold text-slate-900">
                        <span>{formatCurrency(item.subtotal)}</span>
                      </td>
                    </tr>

                    {hasAuditAlert && (
                      <tr className="bg-amber-50/30 border-b border-amber-100">
                        <td colSpan={5} className="p-3 pt-0">
                          <div className="rounded-lg border border-amber-200/90 bg-white/95 p-3 text-xs space-y-2.5 shadow-2xs">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2">
                                <span className="font-bold text-slate-800 flex items-center gap-1.5 text-[11px]">
                                  <AlertTriangle className="h-3.5 w-3.5 text-amber-600" />
                                  Auditoria de Item:
                                </span>
                                {effectiveAuditStatus === "pending" && (
                                  <Badge className="bg-amber-100 text-amber-900 border-amber-300 text-[10px] font-bold">
                                    Auditoria Pendente
                                  </Badge>
                                )}
                                {effectiveAuditStatus === "approved" && (
                                  <Badge className="bg-emerald-100 text-emerald-900 border-emerald-300 text-[10px] font-bold">
                                    Item Aprovado
                                  </Badge>
                                )}
                                {effectiveAuditStatus === "rejected" && (
                                  <Badge className="bg-rose-100 text-rose-900 border-rose-300 text-[10px] font-bold">
                                    Item Rejeitado
                                  </Badge>
                                )}
                              </div>

                              {canAudit && (
                                <div className="flex items-center gap-2">
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={effectiveAuditStatus === "approved"}
                                    onClick={() =>
                                      setItemAuditDecisions((prev) => ({
                                        ...prev,
                                        [item.id]: "approved",
                                      }))
                                    }
                                    className="h-7 text-[11px] font-semibold text-emerald-700 border-emerald-300 hover:bg-emerald-50 gap-1 px-2.5"
                                  >
                                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                                    Aprovar{" "}
                                    {item.isOutOfScope ? "Extra" : "Excedente"}
                                  </Button>
                                  <Button
                                    type="button"
                                    size="sm"
                                    variant="outline"
                                    disabled={effectiveAuditStatus === "rejected"}
                                    onClick={() =>
                                      setItemAuditDecisions((prev) => ({
                                        ...prev,
                                        [item.id]: "rejected",
                                      }))
                                    }
                                    className="h-7 text-[11px] font-semibold text-rose-700 border-rose-300 hover:bg-rose-50 gap-1 px-2.5"
                                  >
                                    <X className="h-3.5 w-3.5 text-rose-600" />
                                    Rejeitar{" "}
                                    {item.isOutOfScope ? "Extra" : "Excedente"}
                                  </Button>
                                </div>
                              )}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                              <div className="sm:col-span-9 space-y-1">
                                {item.exceededReason && (
                                  <p className="text-[11px] text-slate-600">
                                    <strong>Motivo do Excedente:</strong>{" "}
                                    <span className="text-slate-800">
                                      {EXCEEDED_REASON_LABELS[
                                        item.exceededReason
                                      ] || item.exceededReason}
                                    </span>
                                  </p>
                                )}
                                {item.justificationNotes && (
                                  <p className="text-[11px] text-slate-600 italic">
                                    <strong>Justificativa do instalador:</strong>{" "}
                                    &ldquo;{item.justificationNotes}&rdquo;
                                  </p>
                                )}
                              </div>

                              {item.evidencePhotoUrl && (
                                <div className="sm:col-span-3 flex items-center justify-start sm:justify-end">
                                  <Button
                                    type="button"
                                    variant="unstyled"
                                    size="auto"
                                    onClick={() =>
                                      setPreviewPhotoUrl(
                                        item.evidencePhotoUrl || null
                                      )
                                    }
                                    className="group relative rounded-lg border border-slate-200 overflow-hidden hover:border-amber-400 transition-all shadow-2xs"
                                    title="Clique para ampliar a foto de evidência da obra"
                                  >
                                    <img
                                      src={item.evidencePhotoUrl}
                                      alt="Foto de Evidência"
                                      className="h-12 w-20 object-cover group-hover:scale-105 transition-transform"
                                    />
                                    <div className="absolute inset-0 bg-slate-900/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                                      <Camera className="h-3.5 w-3.5 text-white" />
                                    </div>
                                  </Button>
                                </div>
                              )}
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>

      {resolvedMeasurement.operationalCosts &&
        resolvedMeasurement.costsTotal > 0 && (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <Car className="h-3.5 w-3.5 text-slate-400" />
                Despesas &amp; Custos de Campo Anexados
              </h4>
              <span className="text-xs font-semibold text-slate-600 font-mono">
                Total Despesas: {formatCurrency(resolvedMeasurement.costsTotal)}
              </span>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5 shadow-2xs space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                {resolvedMeasurement.operationalCosts.transport ? (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <Car className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 block">
                        Transporte:
                      </span>
                      <strong className="font-mono text-slate-900">
                        {formatCurrency(
                          resolvedMeasurement.operationalCosts.transport
                        )}
                      </strong>
                    </div>
                  </div>
                ) : null}

                {resolvedMeasurement.operationalCosts.lodging ? (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <Hotel className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 block">
                        Hospedagem:
                      </span>
                      <strong className="font-mono text-slate-900">
                        {formatCurrency(
                          resolvedMeasurement.operationalCosts.lodging
                        )}
                      </strong>
                    </div>
                  </div>
                ) : null}

                {resolvedMeasurement.operationalCosts.food ? (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <Utensils className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 block">
                        Alimentação:
                      </span>
                      <strong className="font-mono text-slate-900">
                        {formatCurrency(
                          resolvedMeasurement.operationalCosts.food
                        )}
                      </strong>
                    </div>
                  </div>
                ) : null}

                {resolvedMeasurement.operationalCosts.extraSetup ? (
                  <div className="flex items-center gap-2 p-2 rounded-lg bg-slate-50 border border-slate-100">
                    <Wrench className="h-4 w-4 text-slate-400 shrink-0" />
                    <div>
                      <span className="text-[10px] text-slate-500 block">
                        Setup / Risco:
                      </span>
                      <strong className="font-mono text-slate-900">
                        {formatCurrency(
                          resolvedMeasurement.operationalCosts.extraSetup
                        )}
                      </strong>
                    </div>
                  </div>
                ) : null}
              </div>

              {resolvedMeasurement.operationalCosts.notes && (
                <div className="rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600 border border-slate-100">
                  <span className="font-semibold text-slate-700 block mb-0.5">
                    Justificativa do Instalador:
                  </span>
                  <p className="italic">
                    {resolvedMeasurement.operationalCosts.notes}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

      {effectiveSignatureUrl && (
        <div className="rounded-xl border border-slate-200 bg-white p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
              Assinatura Digital Registrada
            </span>
            <p className="text-xs font-bold text-slate-800">
              {effectiveSignatureName}
            </p>
          </div>
          <div className="h-12 px-3 rounded-lg border border-slate-100 bg-slate-50/70 flex items-center justify-center shrink-0">
            <img
              src={effectiveSignatureUrl}
              alt={`Assinatura digital de ${effectiveSignatureName}`}
              className="max-h-10 max-w-[180px] object-contain"
            />
          </div>
        </div>
      )}

      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-3 border-t border-slate-200">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Valor Total:
            </span>
            <span className="text-xl font-black text-slate-900 font-mono">
              {formatCurrency(resolvedMeasurement.grandTotal)}
            </span>
          </div>
        </div>

        {!readOnly && isPending && (
          <div className="flex items-center gap-2 justify-end">
            {onManage ? (
              <Button
                type="button"
                size="sm"
                onClick={() => onManage(resolvedMeasurement)}
                className="text-xs bg-slate-900 hover:bg-slate-800 text-white font-semibold gap-1.5 h-9 shadow-xs"
              >
                <ShieldCheck className="h-4 w-4 text-amber-400" />
                <span>Gerenciar Medição</span>
              </Button>
            ) : (
              <>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => onRequestRework(resolvedMeasurement.id)}
                  className="text-xs text-orange-700 border-orange-300 hover:bg-orange-50 gap-1.5 h-9"
                >
                  <RotateCcw className="h-3.5 w-3.5 text-orange-600" />
                  <span>Solicitar Revisão</span>
                </Button>

                <Button
                  type="button"
                  size="sm"
                  onClick={() =>
                    onApprove(resolvedMeasurement.id, itemAuditDecisions)
                  }
                  className="text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1.5 h-9 shadow-xs"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Aprovar Medição</span>
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      <Dialog
        open={!!previewPhotoUrl}
        onOpenChange={(open) => !open && setPreviewPhotoUrl(null)}
      >
        <DialogContent
          onClose={() => setPreviewPhotoUrl(null)}
          className="max-w-2xl p-4 bg-white"
        >
          <DialogHeader>
            <DialogTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <Camera className="h-4 w-4 text-amber-600" />
              Foto de Evidência da Obra
            </DialogTitle>
          </DialogHeader>
          <div className="mt-2 rounded-xl overflow-hidden border border-slate-200 bg-slate-950 flex items-center justify-center max-h-[70vh]">
            <img
              src={previewPhotoUrl || ""}
              alt="Foto de Evidência da Obra"
              className="max-h-[70vh] w-auto object-contain"
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
