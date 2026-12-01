import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Building2,
  Check,
  Clock,
  Copy,
  Eye,
  FileText,
  Lock,
  MoreHorizontal,
  Pencil,
  Printer,
  Trash2,
} from "lucide-react"
import { GroupedMeasurementsList } from "@/components/shared/GroupedMeasurementsList"
import { Button } from "@/components/ui/button"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { useAuthStore } from "@/stores/authStore"
import type { Measurement } from "@/types/measurement"
import { formatCurrency } from "@/utils/calculations"
import { formatShortDatePtBr } from "@/utils/dateGrouping"
import { MeasurementStatusBadge } from "./MeasurementStatusBadge"

function formatLastActivityTimePtBr(
  updatedAt?: string | null,
  createdAt?: string | null
): string | null {
  const iso = updatedAt || createdAt
  if (!iso) return null
  const parsed = new Date(iso)
  if (Number.isNaN(parsed.getTime())) return null

  const day = String(parsed.getDate()).padStart(2, "0")
  const month = String(parsed.getMonth() + 1).padStart(2, "0")
  const hours = String(parsed.getHours()).padStart(2, "0")
  const minutes = String(parsed.getMinutes()).padStart(2, "0")
  return `${day}/${month} às ${hours}:${minutes}`
}

interface MeasurementTableProps {
  measurements: Measurement[]
  pendingActionId?: string | null
  onOpenDetail?: (measurement: Measurement) => void
  onEdit: (id: string) => void
  onCopyLink: (measurement: Measurement) => void
  onPrintPdf: (measurementId: string) => void
  onDelete: (id: string) => Promise<boolean> | void
  onFinalize?: (id: string) => Promise<boolean> | void
}

export function MeasurementTable({
  measurements,
  pendingActionId = null,
  onOpenDetail,
  onEdit,
  onCopyLink,
  onPrintPdf,
  onDelete,
  onFinalize,
}: MeasurementTableProps) {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const isMember = user?.role === "MEMBER"
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [copiedId, setCopiedId] = useState<string | null>(null)

  const handleCopy = (m: Measurement) => {
    onCopyLink(m)
    setCopiedId(m.id)
    setTimeout(() => setCopiedId(null), 2000)
  }

  return (
    <GroupedMeasurementsList
      measurements={measurements}
      renderGroupContent={(groupItems) => (
        <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
          <Table>
            <TableHeader className="bg-slate-50/80">
              <TableRow className="border-b border-slate-200">
                <TableHead className="font-semibold text-slate-700 text-xs">
                  Medição / Obra
                </TableHead>
                <TableHead className="font-semibold text-slate-700 text-xs">
                  Destinatário
                </TableHead>
                <TableHead className="font-semibold text-slate-700 text-xs w-36">
                  Data / Atualização
                </TableHead>
                <TableHead className="font-semibold text-slate-700 text-xs text-center w-20">
                  Itens
                </TableHead>
                <TableHead className="font-semibold text-slate-700 text-xs w-36 text-right">
                  Valor Total
                </TableHead>
                <TableHead className="font-semibold text-slate-700 text-xs w-36 text-center">
                  Status
                </TableHead>
                <TableHead className="font-semibold text-slate-700 text-xs w-40 text-center">
                  Ações
                </TableHead>
              </TableRow>
            </TableHeader>

            <TableBody>
              {groupItems.map((measurement) => {
                const canEdit =
                  measurement.status !== "approved" &&
                  !measurement.isLockedInPayout
                const canDelete =
                  measurement.status !== "approved" &&
                  !measurement.isLockedInPayout
                const isDraft = measurement.status === "draft"
                const isBusy = pendingActionId === measurement.id
                const itemsCount =
                  measurement.itemsCount ?? measurement.items.length
                const lastActivityTime = formatLastActivityTimePtBr(
                  measurement.updatedAt,
                  measurement.createdAt
                )

                return (
                  <TableRow
                    key={measurement.id}
                    className="hover:bg-slate-50/70 transition-colors border-b border-slate-100"
                  >
                    <TableCell className="py-3.5">
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <Button
                            type="button"
                            variant="unstyled"
                            size="auto"
                            onClick={() =>
                              navigate(`/medicoes/${measurement.id}`)
                            }
                            className="font-bold text-slate-900 text-sm hover:text-amber-800 hover:underline transition-colors text-left"
                            title="Ver detalhes da medição"
                          >
                            {measurement.title}
                          </Button>
                          {measurement.isLockedInPayout && (
                            <span className="inline-flex items-center gap-1 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600">
                              <Lock className="h-3 w-3" />
                              Quitada
                            </span>
                          )}
                        </div>
                        {measurement.projectTitle && (
                          <p className="text-xs text-slate-500 line-clamp-1">
                            {measurement.projectTitle}
                          </p>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="py-3.5">
                      <div className="flex items-center gap-1.5 text-xs text-slate-700">
                        <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                        <span className="font-medium truncate max-w-[180px]">
                          {measurement.clientName ||
                            measurement.collaboratorName ||
                            "Liderança de Campo"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="py-3.5 whitespace-nowrap">
                      <div className="space-y-0.5">
                        <span className="text-xs font-medium text-slate-700 block">
                          {formatShortDatePtBr(measurement.date)}
                        </span>
                        {lastActivityTime && (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] text-slate-400"
                            title={
                              measurement.updatedAt
                                ? "Horário da última alteração"
                                : "Horário de criação"
                            }
                          >
                            <Clock className="h-3 w-3 shrink-0" />
                            {lastActivityTime}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="py-3.5 text-center">
                      <span className="inline-flex items-center justify-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                        {itemsCount}
                      </span>
                    </TableCell>

                    <TableCell className="py-3.5 text-right font-mono">
                      <div className="flex flex-col items-end">
                        <span className="font-bold text-slate-900 text-sm">
                          {formatCurrency(measurement.grandTotal)}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="py-3.5 text-center">
                      <MeasurementStatusBadge status={measurement.status} />
                    </TableCell>

                    <TableCell className="py-3.5 text-center">
                      {deletingId === measurement.id ? (
                        <div className="flex items-center justify-center gap-1 animate-in fade-in">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={isBusy}
                            className="h-7 text-xs px-2"
                            onClick={() => setDeletingId(null)}
                          >
                            Não
                          </Button>
                          <Button
                            variant="destructive"
                            size="sm"
                            disabled={isBusy}
                            className="h-7 text-xs px-2 bg-rose-600 hover:bg-rose-700"
                            onClick={async () => {
                              await onDelete(measurement.id)
                              setDeletingId(null)
                            }}
                          >
                            {isBusy ? "..." : "Excluir"}
                          </Button>
                        </div>
                      ) : (
                        <div className="flex items-center justify-center gap-1">
                          {isDraft && onFinalize && (
                            <Button
                              size="sm"
                              disabled={isBusy}
                              onClick={() => onFinalize(measurement.id)}
                              className="h-7 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1 px-2.5 shadow-2xs"
                              title="Finalizar e enviar medição para conferência"
                            >
                              <Check className="h-3.5 w-3.5" />
                              <span>{isBusy ? "..." : "Finalizar"}</span>
                            </Button>
                          )}

                          {onOpenDetail && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => onOpenDetail(measurement)}
                              className="h-8 w-8 text-slate-500 hover:text-amber-700 hover:bg-amber-50"
                              title="Resumo Rápido"
                              aria-label="Resumo Rápido"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                                title="Opções da medição"
                              >
                                <MoreHorizontal className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem
                                onClick={() =>
                                  navigate(`/medicoes/${measurement.id}`)
                                }
                              >
                                <FileText className="h-4 w-4 text-slate-500" />
                                <span>Visualizar Detalhes</span>
                              </DropdownMenuItem>

                              {canEdit && (
                                <DropdownMenuItem
                                  onClick={() => onEdit(measurement.id)}
                                >
                                  <Pencil className="h-4 w-4 text-amber-500" />
                                  <span>Editar</span>
                                </DropdownMenuItem>
                              )}

                              {isDraft && onFinalize && (
                                <DropdownMenuItem
                                  disabled={isBusy}
                                  onClick={() => onFinalize(measurement.id)}
                                  className="text-emerald-700 focus:text-emerald-800 focus:bg-emerald-50 font-medium"
                                >
                                  <Check className="h-4 w-4 text-emerald-600" />
                                  <span>Finalizar Medição</span>
                                </DropdownMenuItem>
                              )}

                              <DropdownMenuItem
                                disabled={isBusy}
                                onClick={() => onPrintPdf(measurement.id)}
                              >
                                <Printer className="h-4 w-4 text-blue-500" />
                                <span>Imprimir / PDF</span>
                              </DropdownMenuItem>

                              {!isMember && (
                                <DropdownMenuItem
                                  onClick={() => handleCopy(measurement)}
                                >
                                  {copiedId === measurement.id ? (
                                    <Check className="h-4 w-4 text-emerald-600" />
                                  ) : (
                                    <Copy className="h-4 w-4 text-slate-500" />
                                  )}
                                  <span>
                                    {copiedId === measurement.id
                                      ? "Link Copiado!"
                                      : "Copiar Link Interno"}
                                  </span>
                                </DropdownMenuItem>
                              )}

                              {canDelete && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={() =>
                                      setDeletingId(measurement.id)
                                    }
                                    className="text-rose-600 focus:text-rose-700 focus:bg-rose-50"
                                  >
                                    <Trash2 className="h-4 w-4 text-rose-500" />
                                    <span>Excluir</span>
                                  </DropdownMenuItem>
                                </>
                              )}
                            </DropdownMenuContent>
                          </DropdownMenu>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}
    />
  )
}
