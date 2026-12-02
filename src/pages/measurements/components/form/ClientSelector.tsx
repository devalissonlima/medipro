import { useEffect, useMemo, useRef, useState } from "react"
import { Building2, Check, ChevronDown, Plus, Shield, UserCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useToast } from "@/components/ui/use-toast"
import { useClientsList, useCreateClient } from "@/hooks/api/useClients"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { maskPhone, onlyDigits } from "@/utils/masks"

interface ClientSelectorProps {
  clientId: string
  clientName: string
  isTeamContext: boolean
  error?: string
  onSelectClient: (id: string, name: string) => void
  onToggleTeamContext: (isTeam: boolean) => void
}

export function ClientSelector({
  clientId,
  clientName,
  isTeamContext,
  error,
  onSelectClient,
  onToggleTeamContext,
}: ClientSelectorProps) {
  const { toast } = useToast()
  const { data: clientsPage } = useClientsList({
    page: 1,
    pageSize: 100,
    status: "active",
  })
  const createClientMutation = useCreateClient()

  const clients = useMemo(
    () => clientsPage?.items ?? [],
    [clientsPage?.items]
  )

  const [searchTerm, setSearchTerm] = useState(clientName)
  const [isOpen, setIsOpen] = useState(false)
  const [showQuickCreate, setShowQuickCreate] = useState(false)
  const [quickPhone, setQuickPhone] = useState("")

  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    setSearchTerm(clientName)
  }, [clientName])

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  const filteredClients = useMemo(() => {
    const q = searchTerm.toLowerCase().trim()
    if (!q) return clients
    return clients.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        (c.companyName?.toLowerCase().includes(q) ?? false)
    )
  }, [clients, searchTerm])

  const handleSelect = (id: string, name: string) => {
    onSelectClient(id, name)
    setSearchTerm(name)
    setIsOpen(false)
  }

  const handleCreateQuick = async () => {
    if (!searchTerm.trim() || createClientMutation.isPending) return
    try {
      const created = await createClientMutation.mutateAsync({
        name: searchTerm.trim(),
        clientType: "residential",
        phone: onlyDigits(quickPhone) || "11999990000",
      })
      const displayName = created.companyName || created.name
      handleSelect(created.id, displayName)
      setShowQuickCreate(false)
      setQuickPhone("")
      toast({
        title: "Cliente cadastrado",
        description: `${displayName} foi adicionado e selecionado.`,
      })
    } catch (err) {
      toast({
        variant: "destructive",
        title: "Erro ao cadastrar cliente",
        description: getApiErrorMessage(err),
      })
    }
  }

  return (
    <div className="space-y-3" ref={containerRef}>
      <div className="flex items-center justify-between">
        <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
          <Building2 className="h-4 w-4 text-slate-500" />
          Destinatário da Medição <span className="text-rose-500">*</span>
        </label>
        <div className="flex items-center gap-1 bg-slate-100 p-0.5 rounded-lg text-[11px] font-medium">
          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => onToggleTeamContext(false)}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              !isTeamContext
                ? "bg-white text-slate-900 shadow-2xs font-semibold"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Cliente / Obra Direta
          </Button>
          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => onToggleTeamContext(true)}
            className={`px-2.5 py-1 rounded-md transition-colors ${
              isTeamContext
                ? "bg-slate-900 text-white shadow-2xs font-semibold"
                : "text-slate-500 hover:text-slate-800"
            }`}
          >
            Liderança da Equipe
          </Button>
        </div>
      </div>

      {isTeamContext ? (
        <div className="flex items-center justify-between rounded-xl border border-blue-200 bg-blue-50/70 p-3.5 text-xs text-blue-900">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-600 text-white shadow-xs">
              <Shield className="h-4 w-4" />
            </div>
            <div>
              <p className="font-bold text-blue-950">
                Enviando diretamente para a Liderança
              </p>
              <p className="text-[11px] text-blue-700">
                A medição será protocolada no painel do Gestor para conferência
                e aprovação.
              </p>
            </div>
          </div>
          <Badge className="bg-blue-600 text-white text-[10px]">
            Equipe Interna
          </Badge>
        </div>
      ) : (
        <div className="relative">
          <div className="relative">
            <Input
              placeholder="Digite o nome do cliente ou construtora..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value)
                setIsOpen(true)
                if (clientId) onSelectClient("", e.target.value)
              }}
              onFocus={() => setIsOpen(true)}
              className={`pr-8 bg-white ${
                error ? "border-rose-400 focus-visible:ring-rose-400" : ""
              }`}
            />
            <ChevronDown className="pointer-events-none absolute right-3 top-3 h-4 w-4 text-slate-400" />
          </div>

          {error && (
            <p className="text-[11px] text-rose-500 font-medium mt-1">
              {error}
            </p>
          )}

          {isOpen && (
            <div className="absolute top-full left-0 right-0 z-30 mt-1 max-h-60 overflow-y-auto rounded-xl border border-slate-200 bg-white p-1.5 shadow-xl">
              {filteredClients.length > 0 ? (
                filteredClients.map((client) => {
                  const isSelected = client.id === clientId
                  const displayName = client.companyName
                    ? `${client.name} (${client.companyName})`
                    : client.name
                  const addr = client.primaryAddress

                  return (
                    <Button
                      key={client.id}
                      type="button"
                      variant="unstyled"
                      size="auto"
                      onClick={() => handleSelect(client.id, client.name)}
                      className={`flex w-full items-center justify-between rounded-lg px-3 py-2 text-left text-xs transition-colors ${
                        isSelected
                          ? "bg-amber-50 text-amber-900 font-semibold"
                          : "hover:bg-slate-100 text-slate-700"
                      }`}
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <UserCheck className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                          <span className="font-medium text-slate-900 truncate">
                            {displayName}
                          </span>
                        </div>
                        {addr && (
                          <span className="text-[11px] text-slate-400 block truncate pl-5">
                            {[addr.street, addr.city]
                              .filter(Boolean)
                              .join(", ")}
                          </span>
                        )}
                      </div>
                      {isSelected && (
                        <Check className="h-4 w-4 text-amber-600 shrink-0 ml-2" />
                      )}
                    </Button>
                  )
                })
              ) : (
                <div className="p-3 text-center text-xs text-slate-500">
                  <p>Nenhum cliente encontrado com esse nome.</p>
                </div>
              )}

              <div className="border-t border-slate-100 p-2 mt-1">
                {showQuickCreate ? (
                  <div className="space-y-2 pt-1 animate-in fade-in">
                    <p className="text-[11px] font-semibold text-slate-700">
                      Cadastrar "{searchTerm || "Novo Cliente"}":
                    </p>
                    <Input
                      placeholder="Telefone / WhatsApp (ex: (11) 99999-8888)"
                      maxLength={15}
                      value={quickPhone}
                      onChange={(e) => setQuickPhone(maskPhone(e.target.value))}
                      className="h-8 text-xs"
                      autoFocus
                    />
                    <div className="flex justify-end gap-1.5 pt-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        disabled={createClientMutation.isPending}
                        className="h-7 text-xs px-2 text-slate-500"
                        onClick={() => setShowQuickCreate(false)}
                      >
                        Cancelar
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        disabled={
                          createClientMutation.isPending || !searchTerm.trim()
                        }
                        className="h-7 text-xs px-3 bg-slate-900 text-white hover:bg-slate-800"
                        onClick={handleCreateQuick}
                      >
                        {createClientMutation.isPending
                          ? "Salvando..."
                          : "Salvar e Selecionar"}
                      </Button>
                    </div>
                  </div>
                ) : (
                  <Button
                    type="button"
                    variant="unstyled"
                    size="auto"
                    onClick={() => setShowQuickCreate(true)}
                    className="flex w-full items-center justify-center gap-1.5 rounded-lg py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100/80 transition-colors"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Cadastrar "{searchTerm || "Novo Cliente"}" na hora
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
