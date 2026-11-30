import {
  Building2,
  Calendar,
  MapPin,
  Pencil,
  Printer,
  Trash2,
} from "lucide-react"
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
import { useMeasurementDetail } from "@/hooks/api/useMeasurements"
import type { Measurement } from "@/types/measurement"
import { formatCurrency } from "@/utils/calculations"
import { exportMeasurementToPDF } from "@/utils/exportUtils"
import { mapMeasurementDetailToView } from "@/utils/measurementMappers"
import { MeasurementStatusBadge } from "./MeasurementStatusBadge"

interface MeasurementDetailModalProps {
  measurementId: string | null
  onClose: () => void
  onEdit?: (measurement: Measurement) => void
  onDelete?: (id: string) => void
}

export function MeasurementDetailModal({
  measurementId,
  onClose,
  onEdit,
  onDelete,
}: MeasurementDetailModalProps) {
  const { data: detail, isLoading } = useMeasurementDetail(measurementId)

  if (!measurementId) return null

  const measurement = detail ? mapMeasurementDetailToView(detail) : null
  const canEdit =
    measurement !== null &&
    measurement.status !== "approved" &&
    !measurement.isLockedInPayout

  return (
    <Dialog open={Boolean(measurementId)} onOpenChange={onClose}>
      <DialogContent onClose={onClose} className="max-w-2xl bg-white">
        {isLoading || !measurement ? (
          <div className="space-y-4 py-4">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="h-32 w-full rounded-xl" />
            <Skeleton className="h-20 w-full rounded-xl" />
          </div>
        ) : (
          <>
            <DialogHeader className="pb-2 border-b border-slate-100">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <MeasurementStatusBadge status={measurement.status} />
                <div className="flex items-center gap-1.5 text-xs text-slate-500">
                  <Calendar className="h-3.5 w-3.5" />
                  <span>Data: {measurement.date}</span>
                </div>
              </div>
              <DialogTitle className="text-xl pt-1">
                {measurement.title}
              </DialogTitle>
              {measurement.location && (
                <DialogDescription className="flex items-center gap-1.5 text-slate-600">
                  <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <span>{measurement.location}</span>
                </DialogDescription>
              )}
            </DialogHeader>

            <div className="space-y-4 py-2 max-h-[65vh] overflow-y-auto">
              <div className="flex items-center gap-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                <span>
                  Destinatário:{" "}
                  <strong className="text-slate-900">
                    {measurement.clientName ||
                      measurement.projectTitle ||
                      "Liderança da Obra"}
                  </strong>
                </span>
              </div>

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Itens da Medição ({measurement.items.length})
                </h4>
                <div className="rounded-lg border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 border-b border-slate-200 font-semibold text-slate-600">
                      <tr>
                        <th className="p-2.5">Serviço & Material</th>
                        <th className="p-2.5 text-center">Qtd.</th>
                        <th className="p-2.5 text-right">Unitário</th>
                        <th className="p-2.5 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {measurement.items.map((item) => (
                        <tr key={item.id} className="hover:bg-slate-50/50">
                          <td className="p-2.5">
                            <p className="font-semibold text-slate-900">
                              {item.serviceName}
                            </p>
                            {item.materialName && (
                              <p className="text-[11px] text-slate-500">
                                {item.materialName}
                              </p>
                            )}
                          </td>
                          <td className="p-2.5 text-center font-mono">
                            {item.quantity} {item.unit}
                          </td>
                          <td className="p-2.5 text-right font-mono">
                            {formatCurrency(item.unitPrice)}
                          </td>
                          <td className="p-2.5 text-right font-mono font-bold text-slate-900">
                            {formatCurrency(item.subtotal)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {measurement.operationalCosts && measurement.costsTotal > 0 && (
                <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3 text-xs space-y-1.5">
                  <div className="flex justify-between font-semibold text-slate-800">
                    <span>Despesas Operacionais de Campo:</span>
                    <span className="font-mono">
                      {formatCurrency(measurement.costsTotal)}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 pt-1">
                    {measurement.operationalCosts.transport ? (
                      <div>
                        Transporte:{" "}
                        <strong>
                          {formatCurrency(
                            measurement.operationalCosts.transport
                          )}
                        </strong>
                      </div>
                    ) : null}
                    {measurement.operationalCosts.lodging ? (
                      <div>
                        Estadia:{" "}
                        <strong>
                          {formatCurrency(measurement.operationalCosts.lodging)}
                        </strong>
                      </div>
                    ) : null}
                    {measurement.operationalCosts.food ? (
                      <div>
                        Alimentação:{" "}
                        <strong>
                          {formatCurrency(measurement.operationalCosts.food)}
                        </strong>
                      </div>
                    ) : null}
                    {measurement.operationalCosts.extraSetup ? (
                      <div>
                        Setup/Risco:{" "}
                        <strong>
                          {formatCurrency(
                            measurement.operationalCosts.extraSetup
                          )}
                        </strong>
                      </div>
                    ) : null}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between rounded-xl bg-slate-900 text-white p-4">
                <div>
                  <p className="text-[11px] text-slate-400 uppercase tracking-wider font-semibold">
                    Valor Total Consolidado
                  </p>
                  <p className="text-xs text-slate-400">
                    Serviços ({formatCurrency(measurement.servicesTotal)}) +
                    Despesas ({formatCurrency(measurement.costsTotal)})
                  </p>
                </div>
                <div className="text-right">
                  <span className="text-2xl font-bold font-mono text-emerald-400">
                    {formatCurrency(measurement.grandTotal)}
                  </span>
                </div>
              </div>
            </div>

            <DialogFooter className="gap-2 sm:gap-2 mt-2">
              {canEdit && onDelete && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onDelete(measurement.id)}
                  className="text-xs gap-1.5 border-rose-200 text-rose-600 hover:bg-rose-50 hover:text-rose-700 mr-auto"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Excluir
                </Button>
              )}

              {canEdit && onEdit && (
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onEdit(measurement)}
                  className="text-xs gap-1.5 border-amber-300 text-amber-800 hover:bg-amber-50"
                >
                  <Pencil className="h-3.5 w-3.5 text-amber-600" />
                  Editar Medição
                </Button>
              )}

              <Button
                type="button"
                variant="outline"
                onClick={() => exportMeasurementToPDF(measurement)}
                className="text-xs gap-1.5"
              >
                <Printer className="h-3.5 w-3.5 text-blue-600" />
                Imprimir / PDF
              </Button>

              <Button
                type="button"
                className="bg-slate-900 text-white hover:bg-slate-800 text-xs"
                onClick={onClose}
              >
                Fechar
              </Button>
            </DialogFooter>
          </>
        )}
      </DialogContent>
    </Dialog>
  )
}
