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
        <>
          {/* Cards Mobile (< 768px) */}
          <div className="md:hidden space-y-2.5">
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
                <div
                  key={measurement.id}
                  className="rounded-xl border border-border bg-card p-3.5 shadow-card space-y-3"
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {measurement.code && (
                          <span className="font-mono text-[10px] font-semibold rounded border border-border bg-muted/60 px-1.5 py-0.5 text-muted-foreground">
                            {measurement.code}
                          </span>
                        )}
                        {measurement.isLockedInPayout && (
                          <span className="inline-flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                            <Lock className="h-3 w-3" strokeWidth={1.75} />
                            Quitada
                          </span>
                        )}
                      </div>

                      <Button
                        type="button"
                        variant="unstyled"
                        size="auto"
                        onClick={() => navigate(`/medicoes/${measurement.id}`)}
                        className="font-bold text-foreground text-sm hover:text-primary text-left block leading-snug"
                      >
                        {measurement.title}
                      </Button>

                      {measurement.projectTitle && (
                        <p className="text-xs text-muted-foreground line-clamp-1">
                          {measurement.projectTitle}
                        </p>
                      )}
                    </div>

                    <MeasurementStatusBadge status={measurement.status} />
                  </div>

                  <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
                    <span className="flex items-center gap-1.5 min-w-0 truncate">
                      <Building2 className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                      <span className="truncate">
                        {measurement.clientName ||
                          measurement.collaboratorName ||
                          "Liderança de Campo"}
                      </span>
                    </span>
                    <span className="shrink-0 font-mono text-[11px] tabular-nums">
                      {itemsCount} {itemsCount === 1 ? "item" : "itens"}
                    </span>
                  </div>

                  <div className="flex items-end justify-between gap-2 pt-2.5 border-t border-border/70">
                    <div>
                      <span className="text-[11px] font-mono text-muted-foreground block tabular-nums">
                        {formatShortDatePtBr(measurement.date)}
                        {lastActivityTime ? ` · ${lastActivityTime}` : ""}
                      </span>
                      <span className="font-mono text-base font-bold text-foreground tabular-nums">
                        {formatCurrency(measurement.grandTotal)}
                      </span>
                    </div>

                    {deletingId === measurement.id ? (
                      <div className="flex items-center gap-1.5">
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          disabled={isBusy}
                          className="min-h-11 px-3 text-xs"
                          onClick={() => setDeletingId(null)}
                        >
                          Não
                        </Button>
                        <Button
                          type="button"
                          variant="destructive"
                          size="sm"
                          disabled={isBusy}
                          className="min-h-11 px-3 text-xs"
                          onClick={async () => {
                            await onDelete(measurement.id)
                            setDeletingId(null)
                          }}
                        >
                          {isBusy ? "..." : "Excluir"}
                        </Button>
                      </div>
                    ) : (
                      <div className="flex items-center gap-1.5">
                        {isDraft && onFinalize && (
                          <Button
                            type="button"
                            size="sm"
                            disabled={isBusy}
                            onClick={() => onFinalize(measurement.id)}
                            className="min-h-11 px-3 text-xs bg-emerald-600 hover:bg-emerald-700 text-white font-semibold gap-1"
                          >
                            <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                            <span>{isBusy ? "..." : "Finalizar"}</span>
                          </Button>
                        )}

                        {onOpenDetail && (
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            onClick={() => onOpenDetail(measurement)}
                            className="h-11 w-11 text-muted-foreground hover:text-primary"
                            aria-label="Resumo Rápido"
                          >
                            <Eye className="h-4 w-4" strokeWidth={1.75} />
                          </Button>
                        )}

                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button
                              type="button"
                              variant="outline"
                              size="icon"
                              className="h-11 w-11 text-muted-foreground hover:text-foreground"
                              aria-label="Opções da medição"
                            >
                              <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end" className="w-52">
                            <DropdownMenuItem
                              onClick={() =>
                                navigate(`/medicoes/${measurement.id}`)
                              }
                              className="min-h-10"
                            >
                              <FileText
                                className="h-4 w-4 text-muted-foreground"
                                strokeWidth={1.75}
                              />
                              <span>Visualizar Detalhes</span>
                            </DropdownMenuItem>

                            {canEdit && (
                              <DropdownMenuItem
                                onClick={() => onEdit(measurement.id)}
                                className="min-h-10"
                              >
                                <Pencil
                                  className="h-4 w-4 text-primary"
                                  strokeWidth={1.75}
                                />
                                <span>Editar</span>
                              </DropdownMenuItem>
                            )}

                            {isDraft && onFinalize && (
                              <DropdownMenuItem
                                disabled={isBusy}
                                onClick={() => onFinalize(measurement.id)}
                                className="min-h-10 text-emerald-700 dark:text-emerald-300 font-medium"
                              >
                                <Check className="h-4 w-4" strokeWidth={1.75} />
                                <span>Finalizar Medição</span>
                              </DropdownMenuItem>
                            )}

                            <DropdownMenuItem
                              disabled={isBusy}
                              onClick={() => onPrintPdf(measurement.id)}
                              className="min-h-10"
                            >
                              <Printer
                                className="h-4 w-4 text-sky-600 dark:text-sky-400"
                                strokeWidth={1.75}
                              />
                              <span>Imprimir / PDF</span>
                            </DropdownMenuItem>

                            {!isMember && (
                              <DropdownMenuItem
                                onClick={() => handleCopy(measurement)}
                                className="min-h-10"
                              >
                                {copiedId === measurement.id ? (
                                  <Check
                                    className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                                    strokeWidth={1.75}
                                  />
                                ) : (
                                  <Copy
                                    className="h-4 w-4 text-muted-foreground"
                                    strokeWidth={1.75}
                                  />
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
                                  onClick={() => setDeletingId(measurement.id)}
                                  className="min-h-10 text-rose-600 dark:text-rose-400"
                                >
                                  <Trash2 className="h-4 w-4" strokeWidth={1.75} />
                                  <span>Excluir</span>
                                </DropdownMenuItem>
                              </>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </div>
                    )}
                  </div>
                </div>
              )
            })}
          </div>

          {/* Tabela Desktop/Tablet (md:+) */}
          <div className="hidden md:block rounded-xl border border-border bg-card overflow-hidden shadow-card">
            <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Medição / Obra</TableHead>
                <TableHead>Destinatário</TableHead>
                <TableHead className="w-36">Data / Atualização</TableHead>
                <TableHead className="text-center w-20">Itens</TableHead>
                <TableHead className="w-36 text-right">Valor Total</TableHead>
                <TableHead className="w-36 text-center">Status</TableHead>
                <TableHead className="w-40 text-center">Ações</TableHead>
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
                  <TableRow key={measurement.id}>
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
                            className="font-bold text-foreground text-sm hover:text-primary hover:underline transition-colors text-left"
                            title="Ver detalhes da medição"
                          >
                            {measurement.title}
                          </Button>
                          {measurement.code && (
                            <span className="font-mono text-[10px] font-semibold rounded border border-border bg-muted/60 px-1.5 py-0.5 text-muted-foreground">
                              {measurement.code}
                            </span>
                          )}
                          {measurement.isLockedInPayout && (
                            <span className="inline-flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                              <Lock className="h-3 w-3" strokeWidth={1.75} />
                              Quitada
                            </span>
                          )}
                        </div>
                        {measurement.projectTitle && (
                          <p className="text-xs text-muted-foreground line-clamp-1">
                            {measurement.projectTitle}
                          </p>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="py-3.5">
                      <div className="flex items-center gap-1.5 text-xs text-foreground/85">
                        <Building2
                          className="h-3.5 w-3.5 text-muted-foreground shrink-0"
                          strokeWidth={1.75}
                        />
                        <span className="font-medium truncate max-w-[180px]">
                          {measurement.clientName ||
                            measurement.collaboratorName ||
                            "Liderança de Campo"}
                        </span>
                      </div>
                    </TableCell>

                    <TableCell className="py-3.5 whitespace-nowrap">
                      <div className="space-y-0.5">
                        <span className="text-xs font-mono font-medium text-foreground block tabular-nums">
                          {formatShortDatePtBr(measurement.date)}
                        </span>
                        {lastActivityTime && (
                          <span
                            className="inline-flex items-center gap-1 text-[11px] font-mono text-muted-foreground tabular-nums"
                            title={
                              measurement.updatedAt
                                ? "Horário da última alteração"
                                : "Horário de criação"
                            }
                          >
                            <Clock
                              className="h-3 w-3 shrink-0"
                              strokeWidth={1.75}
                            />
                            {lastActivityTime}
                          </span>
                        )}
                      </div>
                    </TableCell>

                    <TableCell className="py-3.5 text-center">
                      <span className="inline-flex items-center justify-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground tabular-nums">
                        {itemsCount}
                      </span>
                    </TableCell>

                    <TableCell className="py-3.5 text-right font-mono tabular-nums">
                      <span className="font-bold text-foreground text-sm">
                        {formatCurrency(measurement.grandTotal)}
                      </span>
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
                            className="h-7 text-xs px-2"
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
                              <Check className="h-3.5 w-3.5" strokeWidth={1.75} />
                              <span>{isBusy ? "..." : "Finalizar"}</span>
                            </Button>
                          )}

                          {onOpenDetail && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => onOpenDetail(measurement)}
                              className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10"
                              title="Resumo Rápido"
                              aria-label="Resumo Rápido"
                            >
                              <Eye className="h-4 w-4" strokeWidth={1.75} />
                            </Button>
                          )}

                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button
                                variant="ghost"
                                size="icon"
                                className="h-8 w-8 text-muted-foreground hover:text-foreground"
                                title="Opções da medição"
                              >
                                <MoreHorizontal
                                  className="h-4 w-4"
                                  strokeWidth={1.75}
                                />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end" className="w-48">
                              <DropdownMenuItem
                                onClick={() =>
                                  navigate(`/medicoes/${measurement.id}`)
                                }
                              >
                                <FileText
                                  className="h-4 w-4 text-muted-foreground"
                                  strokeWidth={1.75}
                                />
                                <span>Visualizar Detalhes</span>
                              </DropdownMenuItem>

                              {canEdit && (
                                <DropdownMenuItem
                                  onClick={() => onEdit(measurement.id)}
                                >
                                  <Pencil
                                    className="h-4 w-4 text-primary"
                                    strokeWidth={1.75}
                                  />
                                  <span>Editar</span>
                                </DropdownMenuItem>
                              )}

                              {isDraft && onFinalize && (
                                <DropdownMenuItem
                                  disabled={isBusy}
                                  onClick={() => onFinalize(measurement.id)}
                                  className="text-emerald-700 dark:text-emerald-300 font-medium"
                                >
                                  <Check className="h-4 w-4" strokeWidth={1.75} />
                                  <span>Finalizar Medição</span>
                                </DropdownMenuItem>
                              )}

                              <DropdownMenuItem
                                disabled={isBusy}
                                onClick={() => onPrintPdf(measurement.id)}
                              >
                                <Printer
                                  className="h-4 w-4 text-sky-600 dark:text-sky-400"
                                  strokeWidth={1.75}
                                />
                                <span>Imprimir / PDF</span>
                              </DropdownMenuItem>

                              {!isMember && (
                                <DropdownMenuItem
                                  onClick={() => handleCopy(measurement)}
                                >
                                  {copiedId === measurement.id ? (
                                    <Check
                                      className="h-4 w-4 text-emerald-600 dark:text-emerald-400"
                                      strokeWidth={1.75}
                                    />
                                  ) : (
                                    <Copy
                                      className="h-4 w-4 text-muted-foreground"
                                      strokeWidth={1.75}
                                    />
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
                                    className="text-rose-600 dark:text-rose-400"
                                  >
                                    <Trash2 className="h-4 w-4" strokeWidth={1.75} />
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
        </>
      )}
    />
  )
}
