import { useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  Briefcase,
  Building2,
  Calendar,
  CreditCard,
  ExternalLink,
  History,
  Mail,
  MapPin,
  MessageCircle,
  Pencil,
  Plus,
  ReceiptText,
  Star,
  Trash2,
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
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/components/ui/use-toast"
import { useBudgetsList } from "@/hooks/api/useBudgets"
import {
  useAddClientAddress,
  useClientDetail,
  useDeleteClientAddress,
  useSetPrimaryClientAddress,
  useUpdateClientAddress,
} from "@/hooks/api/useClients"
import { useMeasurementsList } from "@/hooks/api/useMeasurements"
import { useProjectsList } from "@/hooks/api/useProjects"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { MeasurementStatusBadge } from "@/pages/measurements/components/MeasurementStatusBadge"
import { useAuthStore } from "@/stores/authStore"
import type { ClientAddressResponse } from "@/types/api"
import type { Client } from "@/types/client"
import { CLIENT_TYPE_CONFIG } from "@/types/client"
import { formatCurrency } from "@/utils/calculations"
import {
  formatDocumentDisplay,
  formatPhoneDisplay,
  maskCep,
  onlyDigits,
} from "@/utils/masks"

interface ClientHistoryDrawerProps {
  client: Client | null
  canManage: boolean
  onClose: () => void
}

interface AddressFormState {
  id?: string
  label: string
  street: string
  number: string
  complement: string
  neighborhood: string
  city: string
  state: string
  zipCode: string
  isPrimary: boolean
}

const EMPTY_ADDRESS_FORM: AddressFormState = {
  label: "",
  street: "",
  number: "",
  complement: "",
  neighborhood: "",
  city: "",
  state: "",
  zipCode: "",
  isPrimary: false,
}

export function ClientHistoryDrawer({
  client,
  canManage,
  onClose,
}: ClientHistoryDrawerProps) {
  const navigate = useNavigate()
  const { toast } = useToast()
  const user = useAuthStore((state) => state.user)
  const isSolo = user?.role === "SOLO"
  const canViewBudgets = user?.role !== "MEMBER"

  const [addressFormOpen, setAddressFormOpen] = useState(false)
  const [addressForm, setAddressForm] =
    useState<AddressFormState>(EMPTY_ADDRESS_FORM)

  const { data: detail, isLoading: isLoadingDetail } = useClientDetail(
    client?.id
  )
  const { data: projectsPage } = useProjectsList(
    { clientId: client?.id, page: 1, pageSize: 20 },
    Boolean(client?.id)
  )
  const { data: budgetsPage } = useBudgetsList(
    { clientId: client?.id, page: 1, pageSize: 20 },
    Boolean(client?.id && canViewBudgets)
  )
  const { data: measurementsPage } = useMeasurementsList(
    { page: 1, pageSize: 100 },
    Boolean(client?.id)
  )

  const addAddressMutation = useAddClientAddress()
  const updateAddressMutation = useUpdateClientAddress()
  const setPrimaryMutation = useSetPrimaryClientAddress()
  const deleteAddressMutation = useDeleteClientAddress()

  if (!client) return null

  const typeConfig =
    CLIENT_TYPE_CONFIG[client.type] || CLIENT_TYPE_CONFIG.residential
  const cleanPhone = client.phone.replace(/\D/g, "")
  const whatsappUrl = `https://wa.me/55${cleanPhone}`

  const clientMeasurements = (measurementsPage?.items ?? []).filter(
    (m) => m.clientId === client.id
  )
  const clientProjects = projectsPage?.items ?? []
  const clientBudgets = budgetsPage?.items ?? []
  const addresses = detail?.addresses ?? []

  const totalBilled =
    detail?.totalBilledAmount ?? client.totalBilledAmount ?? 0

  const handleCreateMeasurement = () => {
    onClose()
    navigate(`/medicoes/nova?clientId=${client.id}`)
  }

  const openAddAddress = () => {
    setAddressForm(EMPTY_ADDRESS_FORM)
    setAddressFormOpen(true)
  }

  const openEditAddress = (addr: ClientAddressResponse) => {
    setAddressForm({
      id: addr.id,
      label: addr.label || "",
      street: addr.street || "",
      number: addr.number || "",
      complement: addr.complement || "",
      neighborhood: addr.neighborhood || "",
      city: addr.city,
      state: addr.state || "",
      zipCode: maskCep(addr.zipCode || ""),
      isPrimary: addr.isPrimary,
    })
    setAddressFormOpen(true)
  }

  const handleSaveAddress = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!addressForm.city.trim()) {
      toast({
        variant: "destructive",
        title: "Cidade obrigatória",
        description: "Informe ao menos a cidade para salvar o endereço.",
      })
      return
    }

    const payload = {
      label: addressForm.label.trim() || null,
      street: addressForm.street.trim() || null,
      number: addressForm.number.trim() || null,
      complement: addressForm.complement.trim() || null,
      neighborhood: addressForm.neighborhood.trim() || null,
      city: addressForm.city.trim(),
      state: addressForm.state.trim().toUpperCase() || null,
      zipCode: onlyDigits(addressForm.zipCode) || null,
      isPrimary: addressForm.isPrimary,
    }

    try {
      if (addressForm.id) {
        await updateAddressMutation.mutateAsync({
          clientId: client.id,
          addressId: addressForm.id,
          data: payload,
        })
        toast({ title: "Endereço atualizado" })
      } else {
        await addAddressMutation.mutateAsync({
          clientId: client.id,
          data: payload,
        })
        toast({ title: "Endereço adicionado" })
      }
      setAddressFormOpen(false)
      setAddressForm(EMPTY_ADDRESS_FORM)
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao salvar endereço",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleSetPrimary = async (addressId: string) => {
    try {
      await setPrimaryMutation.mutateAsync({
        clientId: client.id,
        addressId,
      })
      toast({ title: "Endereço principal atualizado" })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao definir endereço principal",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleDeleteAddress = async (addressId: string) => {
    try {
      await deleteAddressMutation.mutateAsync({
        clientId: client.id,
        addressId,
      })
      toast({ title: "Endereço removido" })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao remover endereço",
        description: getApiErrorMessage(error),
      })
    }
  }

  const isAddressSaving =
    addAddressMutation.isPending || updateAddressMutation.isPending

  return (
    <Dialog open={Boolean(client)} onOpenChange={(next) => (!next ? onClose() : undefined)}>
      <DialogContent
        onClose={onClose}
        className="max-w-2xl max-h-[90vh] overflow-y-auto"
      >
        <DialogHeader className="pb-3 border-b border-slate-100">
          <div className="flex items-center justify-between gap-2">
            <Badge
              variant="outline"
              className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${typeConfig.badgeClass}`}
            >
              {typeConfig.label}
            </Badge>

            <Badge
              variant="outline"
              className={
                client.status === "active"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200 text-xs"
                  : "bg-slate-100 text-slate-600 border-slate-200 text-xs"
              }
            >
              {client.status === "active" ? "Ativo" : "Inativo"}
            </Badge>
          </div>

          <DialogTitle className="text-xl pt-1">{client.name}</DialogTitle>

          {client.companyName && (
            <DialogDescription className="flex items-center gap-1.5 text-slate-600 font-medium">
              <Building2 className="h-3.5 w-3.5 text-slate-400 shrink-0" />
              <span>{client.companyName}</span>
            </DialogDescription>
          )}
        </DialogHeader>

        <div className="space-y-5 py-2">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="rounded-xl border border-slate-200 bg-slate-50/80 p-3.5 space-y-2 text-xs">
              <span className="font-bold text-slate-700 uppercase tracking-wider block text-[10px]">
                Contatos & Comunicação
              </span>
              <div className="space-y-1">
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 font-semibold text-emerald-700 hover:underline"
                >
                  <MessageCircle className="h-3.5 w-3.5" />
                  <span>{formatPhoneDisplay(client.phone)}</span>
                </a>
                {client.document && (
                  <p className="flex items-center gap-2 text-slate-600 font-mono">
                    <CreditCard className="h-3.5 w-3.5 text-slate-400" />
                    <span>
                      {onlyDigits(client.document).length > 11 ? "CNPJ" : "CPF"}:{" "}
                      {formatDocumentDisplay(client.document)}
                    </span>
                  </p>
                )}
                {client.email && (
                  <p className="flex items-center gap-2 text-slate-600">
                    <Mail className="h-3.5 w-3.5 text-slate-400" />
                    <span>{client.email}</span>
                  </p>
                )}
              </div>
            </div>

            <div className="rounded-xl border border-emerald-200 bg-emerald-50/50 p-3.5 space-y-1 text-xs">
              <span className="font-bold text-emerald-800 uppercase tracking-wider block text-[10px]">
                Consolidado Faturado
              </span>
              <div className="flex items-baseline gap-2 pt-1">
                <span className="text-xl font-bold font-mono text-emerald-700">
                  {formatCurrency(totalBilled)}
                </span>
                <span className="text-slate-500 text-[11px]">
                  ({detail?.totalMeasurementsCount ?? client.totalMeasurementsCount}{" "}
                  medições)
                </span>
              </div>
            </div>
          </div>

          {client.notes && (
            <div className="rounded-lg bg-slate-100/70 p-3 text-xs text-slate-600 border border-slate-200/60">
              <strong className="text-slate-800 block mb-0.5">
                Observações de Obra:
              </strong>
              <p className="italic">{client.notes}</p>
            </div>
          )}

          {/* Endereços do Cliente */}
          <div className="space-y-2.5">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <MapPin className="h-3.5 w-3.5 text-slate-500" />
                Endereços & Locais de Obra
              </h4>
              {canManage && !addressFormOpen && (
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={openAddAddress}
                  className="min-h-10 md:min-h-0 md:h-7 text-xs gap-1 px-2.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Adicionar Endereço
                </Button>
              )}
            </div>

            {addressFormOpen && canManage && (
              <form
                onSubmit={handleSaveAddress}
                className="rounded-xl border border-amber-200 bg-amber-50/40 p-3.5 space-y-2.5"
              >
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  <Input
                    placeholder="Identificação (Ex: Obra Jardins)"
                    value={addressForm.label}
                    onChange={(e) =>
                      setAddressForm((prev) => ({ ...prev, label: e.target.value }))
                    }
                    className="md:h-8 md:text-xs bg-white"
                  />
                  <Input
                    inputMode="numeric"
                    placeholder="CEP (00000-000)"
                    maxLength={9}
                    value={addressForm.zipCode}
                    onChange={(e) =>
                      setAddressForm((prev) => ({
                        ...prev,
                        zipCode: maskCep(e.target.value),
                      }))
                    }
                    className="md:h-8 md:text-xs bg-white font-mono"
                  />
                </div>
                <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
                  <Input
                    placeholder="Rua / Avenida"
                    autoComplete="street-address"
                    value={addressForm.street}
                    onChange={(e) =>
                      setAddressForm((prev) => ({
                        ...prev,
                        street: e.target.value,
                      }))
                    }
                    className="md:h-8 md:text-xs bg-white col-span-3"
                  />
                  <Input
                    placeholder="Nº"
                    value={addressForm.number}
                    onChange={(e) =>
                      setAddressForm((prev) => ({
                        ...prev,
                        number: e.target.value,
                      }))
                    }
                    className="md:h-8 md:text-xs bg-white col-span-1"
                  />
                  <Input
                    placeholder="Bairro"
                    value={addressForm.neighborhood}
                    onChange={(e) =>
                      setAddressForm((prev) => ({
                        ...prev,
                        neighborhood: e.target.value,
                      }))
                    }
                    className="md:h-8 md:text-xs bg-white col-span-2 md:col-span-1"
                  />
                  <Input
                    placeholder="Cidade *"
                    autoComplete="address-level2"
                    value={addressForm.city}
                    onChange={(e) =>
                      setAddressForm((prev) => ({ ...prev, city: e.target.value }))
                    }
                    className="md:h-8 md:text-xs bg-white col-span-2"
                  />
                  <Input
                    placeholder="UF"
                    autoComplete="address-level1"
                    maxLength={2}
                    value={addressForm.state}
                    onChange={(e) =>
                      setAddressForm((prev) => ({
                        ...prev,
                        state: e.target.value.toUpperCase(),
                      }))
                    }
                    className="md:h-8 md:text-xs bg-white uppercase col-span-1"
                  />
                </div>
                <div className="flex flex-col-reverse sm:flex-row sm:items-center sm:justify-end gap-2 pt-1">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setAddressFormOpen(false)}
                    disabled={isAddressSaving}
                    className="min-h-10 md:min-h-0 md:h-7 text-xs w-full sm:w-auto"
                  >
                    Cancelar
                  </Button>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={isAddressSaving}
                    className="min-h-10 md:min-h-0 md:h-7 text-xs w-full sm:w-auto"
                  >
                    {isAddressSaving ? "Salvando..." : "Salvar Endereço"}
                  </Button>
                </div>
              </form>
            )}

            {isLoadingDetail ? (
              <Skeleton className="h-16 w-full rounded-xl" />
            ) : addresses.length === 0 ? (
              <p className="text-xs text-slate-500 rounded-lg border border-dashed border-slate-200 p-3 text-center">
                Nenhum endereço cadastrado ainda.
              </p>
            ) : (
              <div className="space-y-2">
                {addresses.map((addr) => {
                  const line = [
                    addr.street,
                    addr.number,
                    addr.neighborhood,
                    addr.city,
                    addr.state,
                    addr.zipCode ? `CEP ${maskCep(addr.zipCode)}` : null,
                  ]
                    .filter(Boolean)
                    .join(", ")
                  return (
                    <div
                      key={addr.id}
                      className="flex items-start justify-between gap-2 rounded-xl border border-slate-200 bg-white p-3 text-xs"
                    >
                      <div className="space-y-0.5 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="font-semibold text-slate-900">
                            {addr.label || addr.city}
                          </span>
                          {addr.isPrimary && (
                            <Badge className="bg-amber-100 text-amber-800 border-amber-200 text-[10px] px-1.5 py-0">
                              Principal
                            </Badge>
                          )}
                        </div>
                        <p className="text-slate-600">{line}</p>
                      </div>

                      {canManage && (
                        <div className="flex items-center gap-1 shrink-0">
                          {!addr.isPrimary && (
                            <Button
                              type="button"
                              variant="ghost"
                              size="icon"
                              onClick={() => void handleSetPrimary(addr.id)}
                              disabled={setPrimaryMutation.isPending}
                              className="h-7 w-7 text-slate-400 hover:text-amber-600"
                              title="Definir como endereço principal"
                            >
                              <Star className="h-3.5 w-3.5" />
                            </Button>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => openEditAddress(addr)}
                            className="h-7 w-7 text-slate-400 hover:text-slate-900"
                            title="Editar endereço"
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => void handleDeleteAddress(addr.id)}
                            disabled={deleteAddressMutation.isPending}
                            className="h-7 w-7 text-slate-400 hover:text-rose-600"
                            title="Remover endereço"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          {/* Obras & Orçamentos vinculados */}
          {(clientProjects.length > 0 || clientBudgets.length > 0) && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {clientProjects.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <Briefcase className="h-3.5 w-3.5 text-amber-600" />
                    Obras ({clientProjects.length})
                  </h4>
                  <div className="space-y-1.5">
                    {clientProjects.slice(0, 4).map((proj) => (
                      <Button
                        key={proj.id}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onClose()
                          navigate(
                            proj.folderId
                              ? `/projetos/${proj.folderId}/${proj.id}/dashboard`
                              : `/projetos/${proj.id}/dashboard`
                          )
                        }}
                        className="w-full justify-between text-xs h-8 px-2.5"
                      >
                        <span className="truncate">{proj.title}</span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                      </Button>
                    ))}
                  </div>
                </div>
              )}

              {canViewBudgets && clientBudgets.length > 0 && (
                <div className="space-y-1.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                    <ReceiptText className="h-3.5 w-3.5 text-blue-600" />
                    Orçamentos ({clientBudgets.length})
                  </h4>
                  <div className="space-y-1.5">
                    {clientBudgets.slice(0, 4).map((b) => (
                      <Button
                        key={b.id}
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          onClose()
                          navigate(`/orcamentos/${b.id}`)
                        }}
                        className="w-full justify-between text-xs h-8 px-2.5"
                      >
                        <span className="truncate">
                          {b.code} — {b.title}
                        </span>
                        <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                      </Button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Lista de Medições Vinculadas */}
          <div className="space-y-2.5 pt-1">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                <History className="h-3.5 w-3.5 text-slate-500" />
                Histórico de Medições
              </h4>

              {isSolo && client.status === "active" && (
                <Button
                  type="button"
                  size="sm"
                  onClick={handleCreateMeasurement}
                  className="h-7 text-xs gap-1 px-2.5"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Nova Medição</span>
                </Button>
              )}
            </div>

            {clientMeasurements.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500 bg-slate-50">
                <p>Nenhuma medição avulsa vinculada diretamente a este cliente.</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-56 overflow-y-auto pr-1">
                {clientMeasurements.map((m) => (
                  <div
                    key={m.id}
                    onClick={() => {
                      onClose()
                      navigate(`/medicoes/${m.id}`)
                    }}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        onClose()
                        navigate(`/medicoes/${m.id}`)
                      }
                    }}
                    className="flex items-center justify-between rounded-xl border border-slate-200 bg-white p-3 shadow-2xs hover:border-amber-400 hover:bg-amber-50/20 transition-all cursor-pointer group"
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 group-hover:text-amber-800 text-xs transition-colors">
                          {m.title}
                        </span>
                        <MeasurementStatusBadge status={m.status} />
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-slate-400">
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {m.referenceDate}
                        </span>
                        <span>•</span>
                        <span>{m.itemsCount} itens</span>
                      </div>
                    </div>

                    <div className="text-right flex items-center gap-2">
                      <span className="font-mono font-bold text-slate-900 text-xs block">
                        {m.grandTotal !== null
                          ? formatCurrency(m.grandTotal)
                          : formatCurrency(m.payoutGrandTotal)}
                      </span>
                      <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover:text-amber-600 transition-colors shrink-0" />
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <DialogFooter className="mt-3">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="w-full text-xs"
          >
            Fechar
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
