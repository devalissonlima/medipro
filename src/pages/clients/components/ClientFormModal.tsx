import {
  Building2,
  CreditCard,
  FileText,
  Mail,
  MapPin,
  Phone,
  UserPlus,
} from "lucide-react"
import { ResponsiveModal } from "@/components/shared/ResponsiveModal"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import type { Client, ClientType } from "@/types/client"
import { CLIENT_TYPE_CONFIG } from "@/types/client"
import { useClientForm } from "../hooks/useClientForm"

interface ClientFormModalProps {
  open: boolean
  editingClient: Client | null
  onClose: () => void
}

export function ClientFormModal({
  open,
  editingClient,
  onClose,
}: ClientFormModalProps) {
  const {
    isEditing,
    isSubmitting,
    name,
    setName,
    companyName,
    setCompanyName,
    type,
    setType,
    phone,
    setPhone,
    email,
    setEmail,
    documentType,
    handleDocumentTypeChange,
    document,
    setDocument,
    street,
    setStreet,
    number,
    setNumber,
    neighborhood,
    setNeighborhood,
    city,
    setCity,
    state,
    setState,
    notes,
    setNotes,
    errors,
    handleSubmit,
  } = useClientForm({ open, editingClient, onClose })

  return (
    <ResponsiveModal
      open={open}
      onOpenChange={(next) => (!next ? onClose() : undefined)}
      maxWidthClassName="md:max-w-xl"
      icon={
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700 border border-amber-200">
          <UserPlus className="h-5 w-5" />
        </div>
      }
      title={isEditing ? "Editar Cadastro de Cliente" : "Novo Cliente / Obra"}
      description={
        isEditing
          ? "Atualize as informações de contato, endereço da obra e dados cadastrais."
          : "Cadastre um novo cliente ou construtora para vincular orçamentos, obras e medições."
      }
      asForm
      onSubmit={handleSubmit}
      footer={
        <>
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            disabled={isSubmitting}
            className="text-xs"
          >
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={isSubmitting}
            className="text-xs font-semibold"
          >
            {isSubmitting
              ? "Salvando..."
              : isEditing
                ? "Salvar Alterações"
                : "Cadastrar Cliente"}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {errors.form && (
          <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
            {errors.form}
          </div>
        )}

        {/* Seção 1: Tipo e Contato */}
        <div className="space-y-3 rounded-xl border border-border bg-muted/25 p-3.5 md:border-0 md:bg-transparent md:p-0">
          <div className="space-y-1.5">
            <label className="text-xs font-semibold text-slate-700">
              Tipo de Cliente <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-3 gap-2">
              {(Object.keys(CLIENT_TYPE_CONFIG) as ClientType[]).map((t) => {
                const isSelected = type === t
                return (
                  <Button
                    key={t}
                    type="button"
                    variant="unstyled"
                    size="auto"
                    disabled={isSubmitting}
                    onClick={() => setType(t)}
                    className={`min-h-11 md:min-h-0 py-2 px-2 text-xs font-semibold rounded-lg border text-center transition-all ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary shadow-sm"
                        : "bg-card text-muted-foreground border-border hover:bg-muted/50 hover:text-foreground"
                    }`}
                  >
                    {CLIENT_TYPE_CONFIG[t].label}
                  </Button>
                )
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Nome do Contato Principal{" "}
                <span className="text-rose-500">*</span>
              </label>
              <Input
                placeholder="Ex: Dr. Roberto Martins"
                autoComplete="name"
                value={name}
                disabled={isSubmitting}
                onChange={(e) => setName(e.target.value)}
                className={
                  errors.name
                    ? "border-rose-400 focus-visible:ring-rose-400"
                    : ""
                }
                autoFocus
              />
              {errors.name && (
                <p className="text-[11px] text-rose-500 font-medium">
                  {errors.name}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Building2 className="h-3.5 w-3.5 text-slate-400" />
                Empresa / Apelido da Obra
              </label>
              <Input
                placeholder="Ex: Residência Alphaville Zero"
                autoComplete="organization"
                value={companyName}
                disabled={isSubmitting}
                onChange={(e) => setCompanyName(e.target.value)}
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5 text-slate-400" />
                Telefone / WhatsApp <span className="text-rose-500">*</span>
              </label>
              <Input
                type="tel"
                inputMode="tel"
                autoComplete="tel"
                placeholder="(11) 98765-4321"
                value={phone}
                maxLength={15}
                disabled={isSubmitting}
                onChange={(e) => setPhone(e.target.value)}
                className={
                  errors.phone
                    ? "border-rose-400 focus-visible:ring-rose-400"
                    : ""
                }
              />
              {errors.phone && (
                <p className="text-[11px] text-rose-500 font-medium">
                  {errors.phone}
                </p>
              )}
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                E-mail (Opcional)
              </label>
              <Input
                type="email"
                inputMode="email"
                autoComplete="email"
                placeholder="cliente@email.com"
                value={email}
                disabled={isSubmitting}
                onChange={(e) => setEmail(e.target.value)}
                className={
                  errors.email
                    ? "border-rose-400 focus-visible:ring-rose-400"
                    : ""
                }
              />
              {errors.email && (
                <p className="text-[11px] text-rose-500 font-medium">
                  {errors.email}
                </p>
              )}
            </div>
          </div>
        </div>

        {/* Seção 2: Documento */}
        <div className="space-y-1.5 rounded-xl border border-border bg-muted/25 p-3.5 md:border-0 md:bg-transparent md:p-0">
          <div className="flex items-center justify-between gap-2">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <CreditCard className="h-3.5 w-3.5 text-slate-400" />
              Documento ({documentType === "cpf" ? "CPF" : "CNPJ"} - Opcional)
            </label>
            <div className="inline-flex items-center rounded-lg bg-slate-100 p-0.5 text-[11px] font-medium border border-slate-200">
              <Button
                type="button"
                variant="unstyled"
                size="auto"
                disabled={isSubmitting}
                onClick={() => handleDocumentTypeChange("cpf")}
                className={`min-h-9 md:min-h-0 px-3 md:px-2.5 py-0.5 rounded-md transition-all ${
                  documentType === "cpf"
                    ? "bg-white text-slate-900 shadow-2xs font-bold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                CPF
              </Button>
              <Button
                type="button"
                variant="unstyled"
                size="auto"
                disabled={isSubmitting}
                onClick={() => handleDocumentTypeChange("cnpj")}
                className={`min-h-9 md:min-h-0 px-3 md:px-2.5 py-0.5 rounded-md transition-all ${
                  documentType === "cnpj"
                    ? "bg-white text-slate-900 shadow-2xs font-bold"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                CNPJ
              </Button>
            </div>
          </div>
          <Input
            inputMode="numeric"
            placeholder={
              documentType === "cpf" ? "000.000.000-00" : "00.000.000/0001-00"
            }
            value={document}
            maxLength={documentType === "cpf" ? 14 : 18}
            disabled={isSubmitting}
            onChange={(e) => setDocument(e.target.value)}
            className={`text-xs font-mono ${
              errors.document
                ? "border-rose-400 focus-visible:ring-rose-400"
                : ""
            }`}
          />
          {errors.document && (
            <p className="text-[11px] text-rose-500 font-medium">
              {errors.document}
            </p>
          )}
        </div>

        {/* Seção 3: Endereço e Notas */}
        <div className="space-y-2.5 pt-1 border-t border-slate-100">
          <span className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <MapPin className="h-3.5 w-3.5 text-slate-500" />
            Endereço Principal da Obra / Localidade
          </span>

          <div className="grid grid-cols-3 md:grid-cols-4 gap-2">
            <div className="col-span-3 md:col-span-3">
              <Input
                placeholder="Rua / Avenida"
                autoComplete="street-address"
                value={street}
                disabled={isSubmitting}
                onChange={(e) => setStreet(e.target.value)}
                className="md:h-9 md:text-xs"
              />
            </div>
            <div className="col-span-1 md:col-span-1">
              <Input
                placeholder="Nº / Apto"
                value={number}
                disabled={isSubmitting}
                onChange={(e) => setNumber(e.target.value)}
                className="md:h-9 md:text-xs"
              />
            </div>
            <div className="col-span-2 md:col-span-1">
              <Input
                placeholder="Bairro"
                value={neighborhood}
                disabled={isSubmitting}
                onChange={(e) => setNeighborhood(e.target.value)}
                className="md:h-9 md:text-xs"
              />
            </div>
            <div className="col-span-2 md:col-span-2">
              <Input
                placeholder="Cidade"
                autoComplete="address-level2"
                value={city}
                disabled={isSubmitting}
                onChange={(e) => setCity(e.target.value)}
                className="md:h-9 md:text-xs"
              />
            </div>
            <div className="col-span-1 md:col-span-1">
              <Input
                placeholder="UF"
                autoComplete="address-level1"
                maxLength={2}
                value={state}
                disabled={isSubmitting}
                onChange={(e) => setState(e.target.value.toUpperCase())}
                className="md:h-9 md:text-xs uppercase"
              />
            </div>
          </div>

          <div className="space-y-1.5 pt-1">
            <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-slate-400" />
              Observações & Notas de Campo
            </label>
            <Textarea
              rows={2}
              placeholder="Ex: Regras de portaria, contato do mestre de obras, restrição de horário..."
              value={notes}
              disabled={isSubmitting}
              onChange={(e) => setNotes(e.target.value)}
              className="resize-none md:text-xs"
            />
          </div>
        </div>
      </div>
    </ResponsiveModal>
  )
}
