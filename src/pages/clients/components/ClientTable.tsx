import {
  Building2,
  History,
  Mail,
  MapPin,
  MessageCircle,
  MoreHorizontal,
  Pencil,
  Plus,
  Power,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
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
import type { Client } from "@/types/client"
import { CLIENT_TYPE_CONFIG } from "@/types/client"
import { formatCurrency } from "@/utils/calculations"
import {
  formatDocumentDisplay,
  formatPhoneDisplay,
  onlyDigits,
} from "@/utils/masks"

interface ClientTableProps {
  clients: Client[]
  canManage: boolean
  togglingStatusId: string | null
  onEdit: (client: Client) => void
  onOpenHistory: (client: Client) => void
  onCreateMeasurement: (client: Client) => void
  onToggleStatus: (client: Client) => void
}

export function ClientTable({
  clients,
  canManage,
  togglingStatusId,
  onEdit,
  onOpenHistory,
  onCreateMeasurement,
  onToggleStatus,
}: ClientTableProps) {
  const user = useAuthStore((state) => state.user)
  const isSolo = user?.role === "SOLO"

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-xs">
      <Table>
        <TableHeader className="bg-slate-50/80">
          <TableRow className="border-b border-slate-200">
            <TableHead className="font-semibold text-slate-700 text-xs">
              Cliente & Empresa
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs w-36">
              Categoria & Status
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs w-48">
              Contatos
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs">
              Cidade / Localidade
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs text-center w-24">
              Medições
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs text-right w-36">
              Total Faturado
            </TableHead>
            <TableHead className="font-semibold text-slate-700 text-xs text-center w-20">
              Ações
            </TableHead>
          </TableRow>
        </TableHeader>

        <TableBody>
          {clients.map((client) => {
            const typeConfig =
              CLIENT_TYPE_CONFIG[client.type] || CLIENT_TYPE_CONFIG.residential
            const isActive = client.status === "active"
            const cleanPhone = client.phone.replace(/\D/g, "")
            const whatsappUrl = `https://wa.me/55${cleanPhone}`
            const isToggling = togglingStatusId === client.id

            const cityLocation = client.address
              ? `${client.address.city}${
                  client.address.state ? `/${client.address.state}` : ""
                }`
              : "Sem endereço"

            return (
              <TableRow
                key={client.id}
                className={`hover:bg-slate-50/70 transition-colors border-b border-slate-100 ${
                  !isActive ? "opacity-75" : ""
                }`}
              >
                <TableCell className="py-3.5">
                  <div className="space-y-0.5">
                    <Button
                      type="button"
                      variant="unstyled"
                      size="auto"
                      onClick={() => onOpenHistory(client)}
                      className="font-bold text-slate-900 text-sm hover:text-amber-800 transition-colors text-left"
                    >
                      {client.name}
                    </Button>
                    {client.companyName && (
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <Building2 className="h-3 w-3 text-slate-400 shrink-0" />
                        <span className="truncate max-w-xs">
                          {client.companyName}
                        </span>
                      </p>
                    )}
                    {client.document && (
                      <p className="text-[11px] font-mono text-slate-400">
                        {onlyDigits(client.document).length > 11 ? "CNPJ" : "CPF"}:{" "}
                        {formatDocumentDisplay(client.document)}
                      </p>
                    )}
                  </div>
                </TableCell>

                <TableCell className="py-3.5">
                  <div className="flex flex-col items-start gap-1">
                    <Badge
                      variant="outline"
                      className={`text-[11px] font-semibold px-2 py-0.5 rounded-full ${typeConfig.badgeClass}`}
                    >
                      {typeConfig.label}
                    </Badge>
                    <span
                      className={`text-[10px] font-semibold ${
                        isActive ? "text-emerald-700" : "text-slate-500"
                      }`}
                    >
                      {isActive ? "● Ativo" : "○ Inativo"}
                    </span>
                  </div>
                </TableCell>

                <TableCell className="py-3.5">
                  <div className="space-y-1">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-emerald-700 hover:text-emerald-800 font-semibold hover:underline"
                    >
                      <MessageCircle className="h-3.5 w-3.5" />
                      <span>{formatPhoneDisplay(client.phone)}</span>
                    </a>
                    {client.email && (
                      <a
                        href={`mailto:${client.email}`}
                        className="flex items-center gap-1.5 text-[11px] text-slate-500 hover:text-slate-800 truncate max-w-[170px]"
                      >
                        <Mail className="h-3 w-3 text-slate-400 shrink-0" />
                        <span className="truncate">{client.email}</span>
                      </a>
                    )}
                  </div>
                </TableCell>

                <TableCell className="py-3.5 text-xs text-slate-600">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                    <span>{cityLocation}</span>
                  </div>
                  {client.address?.neighborhood && (
                    <span className="text-[11px] text-slate-400 block pl-4">
                      {client.address.neighborhood}
                    </span>
                  )}
                </TableCell>

                <TableCell className="py-3.5 text-center">
                  <span className="inline-flex items-center justify-center rounded-full bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700">
                    {client.totalMeasurementsCount}
                  </span>
                </TableCell>

                <TableCell className="py-3.5 text-right font-mono">
                  <span className="font-bold text-slate-900 text-sm">
                    {formatCurrency(client.totalBilledAmount)}
                  </span>
                </TableCell>

                <TableCell className="py-3.5 text-center">
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        disabled={isToggling}
                        className="h-8 w-8 text-slate-500 hover:text-slate-900 hover:bg-slate-100"
                        title="Ações do cliente"
                      >
                        <MoreHorizontal className="h-4 w-4" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => onOpenHistory(client)}>
                        <History className="h-4 w-4 text-slate-500" />
                        <span>Detalhes & Histórico</span>
                      </DropdownMenuItem>

                      {isSolo && isActive && (
                        <DropdownMenuItem
                          onClick={() => onCreateMeasurement(client)}
                        >
                          <Plus className="h-4 w-4 text-amber-500" />
                          <span>Nova Medição</span>
                        </DropdownMenuItem>
                      )}

                      {canManage && (
                        <>
                          <DropdownMenuItem onClick={() => onEdit(client)}>
                            <Pencil className="h-4 w-4 text-slate-500" />
                            <span>Editar</span>
                          </DropdownMenuItem>

                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            disabled={isToggling}
                            onClick={() => onToggleStatus(client)}
                            className={
                              isActive
                                ? "text-amber-700 focus:text-amber-800 focus:bg-amber-50"
                                : "text-emerald-700 focus:text-emerald-800 focus:bg-emerald-50"
                            }
                          >
                            <Power className="h-4 w-4" />
                            <span>
                              {isActive ? "Inativar Cliente" : "Reativar Cliente"}
                            </span>
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
