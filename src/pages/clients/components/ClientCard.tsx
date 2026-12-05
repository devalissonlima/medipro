import {
  Building2,
  History,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  Power,
} from "lucide-react"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardFooter, CardHeader } from "@/components/ui/card"
import { useAuthStore } from "@/stores/authStore"
import type { Client } from "@/types/client"
import { CLIENT_TYPE_CONFIG } from "@/types/client"
import { formatCurrency } from "@/utils/calculations"
import {
  formatDocumentDisplay,
  formatPhoneDisplay,
  onlyDigits,
} from "@/utils/masks"

interface ClientCardProps {
  client: Client
  canManage: boolean
  isTogglingStatus: boolean
  onEdit: (client: Client) => void
  onOpenHistory: (client: Client) => void
  onCreateMeasurement: (client: Client) => void
  onToggleStatus: (client: Client) => void
}

export function ClientCard({
  client,
  canManage,
  isTogglingStatus,
  onEdit,
  onOpenHistory,
  onCreateMeasurement,
  onToggleStatus,
}: ClientCardProps) {
  const user = useAuthStore((state) => state.user)
  const isSolo = user?.role === "SOLO"
  const isActive = client.status === "active"

  const typeConfig =
    CLIENT_TYPE_CONFIG[client.type] || CLIENT_TYPE_CONFIG.residential
  const cleanPhone = client.phone.replace(/\D/g, "")
  const whatsappUrl = `https://wa.me/55${cleanPhone}`

  const addressFormatted = client.address
    ? [
        client.address.street,
        client.address.number,
        client.address.neighborhood,
        client.address.city,
        client.address.state,
      ]
        .filter(Boolean)
        .join(", ")
    : ""

  return (
    <Card
      className={`flex flex-col justify-between border-border bg-card shadow-card hover:shadow-elevated hover:border-primary/40 transition-all duration-200 relative group overflow-hidden ${
        !isActive ? "opacity-75" : ""
      }`}
    >
      <div
        className={`h-1 w-full transition-colors ${
          isActive
            ? "bg-border group-hover:bg-primary"
            : "bg-muted"
        }`}
      />

      <CardHeader className="p-4 sm:p-5 pb-3 space-y-2.5">
        <div className="flex items-start justify-between gap-2">
          <StatusBadge
            status={client.type}
            label={typeConfig.label}
            showDot={false}
            size="sm"
          />

          <StatusBadge status={client.status} size="sm" />
        </div>

        <div>
          <h3 className="font-display font-bold text-foreground text-base leading-snug group-hover:text-primary transition-colors">
            {client.name}
          </h3>
          {client.companyName && (
            <p className="text-xs font-medium text-muted-foreground mt-0.5 flex items-center gap-1.5">
              <Building2 className="h-3 w-3 text-muted-foreground shrink-0" strokeWidth={1.75} />
              <span>{client.companyName}</span>
            </p>
          )}
          {client.document && (
            <p className="text-[11px] font-mono text-muted-foreground mt-0.5 tabular-nums">
              {onlyDigits(client.document).length > 11 ? "CNPJ" : "CPF"}:{" "}
              {formatDocumentDisplay(client.document)}
            </p>
          )}
        </div>

        {addressFormatted && (
          <p className="text-[11px] text-muted-foreground flex items-start gap-1.5 leading-relaxed">
            <MapPin className="h-3 w-3 text-muted-foreground shrink-0 mt-0.5" strokeWidth={1.75} />
            <span className="line-clamp-2">{addressFormatted}</span>
          </p>
        )}
      </CardHeader>

      <CardContent className="p-4 sm:p-5 pt-0 pb-3 space-y-3">
        <div className="flex flex-wrap items-center gap-2 pt-1">
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300 hover:bg-emerald-500/15 transition-colors tabular-nums"
          >
            <MessageCircle className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>{formatPhoneDisplay(client.phone)}</span>
          </a>

          {client.email && (
            <a
              href={`mailto:${client.email}`}
              className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-muted/60 px-2 py-1 text-xs text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              title={client.email}
            >
              <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span className="truncate max-w-[140px]">{client.email}</span>
            </a>
          )}
        </div>

        <div className="rounded-xl bg-muted/50 border border-border p-3 flex items-center justify-between text-xs">
          <div>
            <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
              Medições
            </span>
            <span className="font-bold text-foreground tabular-nums">
              {client.totalMeasurementsCount}{" "}
              {client.totalMeasurementsCount === 1 ? "medição" : "medições"}
            </span>
          </div>

          <div className="text-right">
            <span className="text-[10px] text-muted-foreground uppercase font-semibold block">
              Total Faturado
            </span>
            <span className="font-mono font-bold text-foreground text-sm tabular-nums">
              {formatCurrency(client.totalBilledAmount)}
            </span>
          </div>
        </div>
      </CardContent>

      <CardFooter className="p-3 sm:p-4 pt-2.5 border-t border-border bg-muted/30 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {isSolo && isActive && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => onCreateMeasurement(client)}
              className="h-8 text-xs font-semibold border-primary/35 text-primary bg-primary/10 hover:bg-primary/15 gap-1 px-2.5"
              title="Lançar nova medição para este cliente"
            >
              <Plus className="h-3.5 w-3.5" strokeWidth={1.75} />
              <span>Nova Medição</span>
            </Button>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => onOpenHistory(client)}
            className="h-8 text-xs text-muted-foreground hover:text-foreground gap-1.5 px-2"
            title="Ver detalhes, endereços e histórico"
          >
            <History className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span className="hidden sm:inline">Detalhes</span>
          </Button>
        </div>

        {canManage && (
          <div className="flex items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => onEdit(client)}
              className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
              title="Editar cliente"
            >
              <Pencil className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isTogglingStatus}
              onClick={() => onToggleStatus(client)}
              className={`h-8 w-8 p-0 ${
                isActive
                  ? "text-muted-foreground hover:text-amber-700 dark:hover:text-amber-300 hover:bg-amber-500/10"
                  : "text-emerald-600 dark:text-emerald-400 hover:bg-emerald-500/10"
              }`}
              title={isActive ? "Inativar cliente" : "Reativar cliente"}
            >
              <Power className="h-3.5 w-3.5" strokeWidth={1.75} />
            </Button>
          </div>
        )}
      </CardFooter>
    </Card>
  )
}
