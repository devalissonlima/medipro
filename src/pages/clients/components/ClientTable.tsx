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
import { StatusBadge } from "@/components/shared/StatusBadge"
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
    <>
      {/* Cards Mobile (< 768px) */}
      <div className="md:hidden space-y-2.5">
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
            <div
              key={client.id}
              className={`rounded-xl border border-border bg-card p-3.5 shadow-card space-y-3 ${
                !isActive ? "opacity-75" : ""
              }`}
            >
              <div className="flex items-start justify-between gap-2.5">
                <div className="min-w-0 flex-1 space-y-0.5">
                  <Button
                    type="button"
                    variant="unstyled"
                    size="auto"
                    onClick={() => onOpenHistory(client)}
                    className="font-bold text-foreground text-sm hover:text-primary transition-colors text-left block"
                  >
                    {client.name}
                  </Button>
                  {client.companyName && (
                    <p className="text-xs text-muted-foreground flex items-center gap-1 truncate">
                      <Building2 className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                      <span className="truncate">{client.companyName}</span>
                    </p>
                  )}
                  {client.document && (
                    <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
                      {onlyDigits(client.document).length > 11 ? "CNPJ" : "CPF"}:{" "}
                      {formatDocumentDisplay(client.document)}
                    </p>
                  )}
                </div>

                <div className="flex flex-col items-end gap-1 shrink-0">
                  <StatusBadge status={client.status} size="sm" />
                  <StatusBadge
                    status={client.type}
                    label={typeConfig.label}
                    showDot={false}
                    size="sm"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-10 items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-semibold hover:underline tabular-nums"
                >
                  <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                  <span>{formatPhoneDisplay(client.phone)}</span>
                </a>
                <span className="flex items-center gap-1 text-muted-foreground truncate">
                  <MapPin className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  <span>{cityLocation}</span>
                </span>
              </div>

              <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-border/70">
                <div>
                  <span className="text-[11px] text-muted-foreground block tabular-nums">
                    {client.totalMeasurementsCount}{" "}
                    {client.totalMeasurementsCount === 1 ? "medição" : "medições"}
                  </span>
                  <span className="font-mono font-bold text-foreground text-base tabular-nums">
                    {formatCurrency(client.totalBilledAmount)}
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => onOpenHistory(client)}
                    className="min-h-11 px-3 text-xs gap-1.5"
                  >
                    <History className="h-3.5 w-3.5" strokeWidth={1.75} />
                    <span>Histórico</span>
                  </Button>

                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        type="button"
                        variant="outline"
                        size="icon"
                        disabled={isToggling}
                        className="h-11 w-11 text-muted-foreground hover:text-foreground"
                        aria-label="Ações do cliente"
                      >
                        <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-52">
                      <DropdownMenuItem
                        onClick={() => onOpenHistory(client)}
                        className="min-h-10"
                      >
                        <History className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                        <span>Detalhes &amp; Histórico</span>
                      </DropdownMenuItem>

                      {isSolo && isActive && (
                        <DropdownMenuItem
                          onClick={() => onCreateMeasurement(client)}
                          className="min-h-10"
                        >
                          <Plus className="h-4 w-4 text-primary" strokeWidth={1.75} />
                          <span>Nova Medição</span>
                        </DropdownMenuItem>
                      )}

                      {canManage && (
                        <>
                          <DropdownMenuItem
                            onClick={() => onEdit(client)}
                            className="min-h-10"
                          >
                            <Pencil className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                            <span>Editar</span>
                          </DropdownMenuItem>

                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            disabled={isToggling}
                            onClick={() => onToggleStatus(client)}
                            className={`min-h-10 ${
                              isActive
                                ? "text-amber-700 dark:text-amber-300"
                                : "text-emerald-700 dark:text-emerald-300"
                            }`}
                          >
                            <Power className="h-4 w-4" strokeWidth={1.75} />
                            <span>
                              {isActive ? "Inativar Cliente" : "Reativar Cliente"}
                            </span>
                          </DropdownMenuItem>
                        </>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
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
            <TableHead>Cliente &amp; Empresa</TableHead>
            <TableHead className="w-40">Categoria &amp; Status</TableHead>
            <TableHead className="w-48">Contatos</TableHead>
            <TableHead>Cidade / Localidade</TableHead>
            <TableHead className="text-center w-24">Medições</TableHead>
            <TableHead className="text-right w-36">Total Faturado</TableHead>
            <TableHead className="text-center w-20">Ações</TableHead>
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
                className={!isActive ? "opacity-75" : undefined}
              >
                <TableCell className="py-3.5">
                  <div className="space-y-0.5">
                    <Button
                      type="button"
                      variant="unstyled"
                      size="auto"
                      onClick={() => onOpenHistory(client)}
                      className="font-bold text-foreground text-sm hover:text-primary transition-colors text-left"
                    >
                      {client.name}
                    </Button>
                    {client.companyName && (
                      <p className="text-xs text-muted-foreground flex items-center gap-1">
                        <Building2 className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                        <span className="truncate max-w-xs">
                          {client.companyName}
                        </span>
                      </p>
                    )}
                    {client.document && (
                      <p className="text-[11px] font-mono text-muted-foreground tabular-nums">
                        {onlyDigits(client.document).length > 11 ? "CNPJ" : "CPF"}:{" "}
                        {formatDocumentDisplay(client.document)}
                      </p>
                    )}
                  </div>
                </TableCell>

                <TableCell className="py-3.5">
                  <div className="flex flex-col items-start gap-1.5">
                    <StatusBadge
                      status={client.type}
                      label={typeConfig.label}
                      showDot={false}
                      size="sm"
                    />
                    <StatusBadge status={client.status} size="sm" />
                  </div>
                </TableCell>

                <TableCell className="py-3.5">
                  <div className="space-y-1">
                    <a
                      href={whatsappUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-xs text-emerald-700 dark:text-emerald-300 font-semibold hover:underline tabular-nums"
                    >
                      <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
                      <span>{formatPhoneDisplay(client.phone)}</span>
                    </a>
                    {client.email && (
                      <a
                        href={`mailto:${client.email}`}
                        className="flex items-center gap-1.5 text-[11px] text-muted-foreground hover:text-foreground truncate max-w-[170px]"
                      >
                        <Mail className="h-3 w-3 shrink-0" strokeWidth={1.75} />
                        <span className="truncate">{client.email}</span>
                      </a>
                    )}
                  </div>
                </TableCell>

                <TableCell className="py-3.5 text-xs text-muted-foreground">
                  <div className="flex items-center gap-1.5 text-foreground">
                    <MapPin className="h-3.5 w-3.5 text-muted-foreground shrink-0" strokeWidth={1.75} />
                    <span>{cityLocation}</span>
                  </div>
                  {client.address?.neighborhood && (
                    <span className="text-[11px] text-muted-foreground block pl-5">
                      {client.address.neighborhood}
                    </span>
                  )}
                </TableCell>

                <TableCell className="py-3.5 text-center">
                  <span className="inline-flex items-center justify-center rounded-full border border-border bg-muted px-2.5 py-0.5 text-xs font-semibold text-foreground tabular-nums">
                    {client.totalMeasurementsCount}
                  </span>
                </TableCell>

                <TableCell className="py-3.5 text-right font-mono tabular-nums">
                  <span className="font-bold text-foreground text-sm">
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
                        className="h-8 w-8 text-muted-foreground hover:text-foreground"
                        title="Ações do cliente"
                      >
                        <MoreHorizontal className="h-4 w-4" strokeWidth={1.75} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end" className="w-48">
                      <DropdownMenuItem onClick={() => onOpenHistory(client)}>
                        <History className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                        <span>Detalhes &amp; Histórico</span>
                      </DropdownMenuItem>

                      {isSolo && isActive && (
                        <DropdownMenuItem
                          onClick={() => onCreateMeasurement(client)}
                        >
                          <Plus className="h-4 w-4 text-primary" strokeWidth={1.75} />
                          <span>Nova Medição</span>
                        </DropdownMenuItem>
                      )}

                      {canManage && (
                        <>
                          <DropdownMenuItem onClick={() => onEdit(client)}>
                            <Pencil className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
                            <span>Editar</span>
                          </DropdownMenuItem>

                          <DropdownMenuSeparator />

                          <DropdownMenuItem
                            disabled={isToggling}
                            onClick={() => onToggleStatus(client)}
                            className={
                              isActive
                                ? "text-amber-700 dark:text-amber-300"
                                : "text-emerald-700 dark:text-emerald-300"
                            }
                          >
                            <Power className="h-4 w-4" strokeWidth={1.75} />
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
    </>
  )
}
