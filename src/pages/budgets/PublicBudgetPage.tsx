import { useState } from "react"
import { useParams } from "react-router-dom"
import {
  AlertCircle,
  Building2,
  Calendar,
  Check,
  Clock,
  CreditCard,
  KeyRound,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Printer,
  ShieldCheck,
  XCircle,
} from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import {
  usePublicBudgetProposal,
  useRespondPublicBudget,
  useVerifyPublicBudgetCode,
} from "@/hooks/api/useBudgets"
import { ApiError, getApiErrorMessage } from "@/lib/fetchApi"
import { BUDGET_STATUS_CONFIG, BUDGET_TYPE_CONFIG } from "@/types/budget"
import type { CatalogItemType } from "@/types/catalog"
import { formatCurrency } from "@/utils/calculations"
import { formatShortDatePtBr } from "@/utils/dateGrouping"
import {
  formatDocumentDisplay,
  formatPhoneDisplay,
  onlyDigits,
} from "@/utils/masks"

const SECTION_META: Record<
  CatalogItemType,
  { title: string; badgeClass: string }
> = {
  labor: {
    title: "Serviços & Mão de Obra",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  material: {
    title: "Materiais & Insumos",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  subcontract: {
    title: "Equipe Auxiliar & Terceiros",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
}

export function PublicBudgetPage() {
  const { token, id } = useParams<{ token?: string; id?: string }>()
  const activeToken = token || id || ""
  const { toast } = useToast()

  const { data: proposal, isLoading, error } =
    usePublicBudgetProposal(activeToken)
  const verifyCodeMutation = useVerifyPublicBudgetCode()
  const respondMutation = useRespondPublicBudget()

  const [codeInput, setCodeInput] = useState("")
  const [verifiedCode, setVerifiedCode] = useState("")
  const [codeError, setCodeError] = useState("")
  const [responderName, setResponderName] = useState("")
  const [comment, setComment] = useState("")

  const handleVerifyCode = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!activeToken) return
    const normalized = codeInput.replace(/\D/g, "").slice(0, 6)
    if (normalized.length !== 6) {
      setCodeError("Informe os 6 dígitos do código de autorização.")
      return
    }

    setCodeError("")
    try {
      const result = await verifyCodeMutation.mutateAsync({
        token: activeToken,
        authorizationCode: normalized,
      })
      if (result.authorized) {
        setVerifiedCode(normalized)
        toast({
          title: "Código validado!",
          description:
            "As opções para aprovar, solicitar revisão ou recusar foram liberadas.",
        })
      }
    } catch (err) {
      setCodeError(
        getApiErrorMessage(err, "Código de autorização inválido.")
      )
    }
  }

  const handleRespond = async (
    decision: "approved" | "in_review" | "rejected"
  ) => {
    if (!activeToken || !verifiedCode) return
    try {
      await respondMutation.mutateAsync({
        token: activeToken,
        data: {
          decision,
          responderName: responderName.trim() || null,
          comment: comment.trim() || null,
          authorizationCode: verifiedCode,
        },
      })
      toast({
        title:
          decision === "approved"
            ? "Proposta aprovada com sucesso!"
            : decision === "in_review"
              ? "Solicitação de revisão enviada!"
              : "Resposta registrada.",
      })
    } catch (err) {
      if (err instanceof ApiError && err.code === "invalid_authorization_code") {
        setVerifiedCode("")
        setCodeError(getApiErrorMessage(err))
      }
      toast({
        variant: "destructive",
        title: "Não foi possível enviar resposta",
        description: getApiErrorMessage(err),
      })
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-slate-100 py-8 px-4">
        <div className="max-w-4xl mx-auto space-y-4">
          <Skeleton className="h-24 w-full rounded-2xl" />
          <Skeleton className="h-[540px] w-full rounded-2xl" />
        </div>
      </div>
    )
  }

  if (error || !proposal) {
    return (
      <div className="min-h-screen bg-slate-100 flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3 shadow-sm">
          <AlertCircle className="h-10 w-10 text-rose-500 mx-auto" />
          <h1 className="text-lg font-bold text-slate-900">
            Proposta indisponível ou link expirado
          </h1>
          <p className="text-xs text-slate-500 leading-relaxed">
            {getApiErrorMessage(
              error,
              "Verifique com a empresa responsável o envio de um novo link de orçamento."
            )}
          </p>
        </div>
      </div>
    )
  }

  const statusInfo =
    BUDGET_STATUS_CONFIG[proposal.status] || BUDGET_STATUS_CONFIG.sent
  const typeInfo =
    BUDGET_TYPE_CONFIG[proposal.budgetType] || BUDGET_TYPE_CONFIG.base
  const primaryColor = proposal.branding.primaryColor || "#0f172a"

  const groupedItems = {
    labor: proposal.items.filter((i) => i.itemType === "labor"),
    material: proposal.items.filter((i) => i.itemType === "material"),
    subcontract: proposal.items.filter((i) => i.itemType === "subcontract"),
  }

  return (
    <div className="min-h-screen bg-slate-100 py-6 sm:py-10 px-4 print:bg-white print:p-0 print:min-h-0">
      <div className="max-w-4xl mx-auto space-y-6 print:max-w-none print:space-y-0">
        {/* Topo de Ações */}
        <div className="print:hidden rounded-2xl border border-slate-200/90 bg-white p-4 sm:p-5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-semibold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200">
                #{proposal.code}
              </span>
              <Badge
                variant="outline"
                className={`text-[10px] font-bold ${typeInfo.badgeClass}`}
              >
                {typeInfo.label}
              </Badge>
              <Badge
                variant="outline"
                className={`text-[10px] font-semibold ${statusInfo.badgeClass}`}
              >
                {statusInfo.label}
              </Badge>
            </div>
            <h1 className="text-base sm:text-lg font-bold text-slate-900 truncate">
              {proposal.title}
            </h1>
          </div>

          <Button
            type="button"
            size="sm"
            onClick={() => window.print()}
            className="h-9 text-xs font-bold bg-slate-900 hover:bg-slate-800 text-white gap-1.5 shadow-xs shrink-0"
          >
            <Printer className="h-4 w-4 text-amber-400" />
            <span>Imprimir / Salvar PDF</span>
          </Button>
        </div>

        {/* Painel de Resposta do Cliente */}
        {proposal.canRespond && (
          <div className="print:hidden rounded-2xl border border-amber-200 bg-amber-50/70 p-4 sm:p-5 space-y-3 shadow-2xs">
            {!verifiedCode ? (
              <form onSubmit={handleVerifyCode} className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-700 border border-amber-200">
                    <Lock className="h-4 w-4" />
                  </div>
                  <div className="space-y-0.5">
                    <h2 className="text-sm font-bold text-slate-900">
                      Responder à proposta
                    </h2>
                    <p className="text-xs text-slate-600">
                      Digite o código de autorização de 6 dígitos enviado pelo
                      responsável para liberar a aprovação, solicitação de
                      revisão ou recusa desta proposta.
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                  <div className="relative w-full sm:w-52">
                    <KeyRound className="absolute left-3 top-2.5 h-4 w-4 text-slate-400 pointer-events-none" />
                    <Input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      placeholder="000000"
                      value={codeInput}
                      disabled={verifyCodeMutation.isPending}
                      onChange={(e) => {
                        setCodeInput(
                          e.target.value.replace(/\D/g, "").slice(0, 6)
                        )
                        if (codeError) setCodeError("")
                      }}
                      className="pl-9 h-9 font-mono text-sm tracking-widest bg-white"
                      aria-label="Código de autorização de 6 dígitos"
                    />
                  </div>
                  <Button
                    type="submit"
                    size="sm"
                    disabled={
                      verifyCodeMutation.isPending || codeInput.length !== 6
                    }
                    className="h-9 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold px-4"
                  >
                    {verifyCodeMutation.isPending
                      ? "Validando..."
                      : "Validar Código"}
                  </Button>
                </div>

                {codeError && (
                  <p className="text-xs font-medium text-rose-600 flex items-center gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                    <span>{codeError}</span>
                  </p>
                )}
              </form>
            ) : (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Responder a esta Proposta
                    </h2>
                    <p className="text-xs text-slate-600">
                      Você pode aprovar, solicitar ajustes ou recusar
                      diretamente por aqui.
                    </p>
                  </div>
                  <Badge
                    variant="outline"
                    className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[11px] font-semibold gap-1"
                  >
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Código autorizado
                  </Badge>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <Input
                    placeholder="Seu nome completo"
                    value={responderName}
                    disabled={respondMutation.isPending}
                    onChange={(e) => setResponderName(e.target.value)}
                    className="h-9 text-xs bg-white"
                  />
                  <Textarea
                    rows={1}
                    placeholder="Comentário ou observação opcional..."
                    value={comment}
                    disabled={respondMutation.isPending}
                    onChange={(e) => setComment(e.target.value)}
                    className="min-h-[36px] text-xs bg-white resize-none"
                  />
                </div>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  <Button
                    type="button"
                    size="sm"
                    disabled={respondMutation.isPending}
                    onClick={() => void handleRespond("approved")}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold gap-1.5"
                  >
                    <Check className="h-3.5 w-3.5" />
                    Aprovar Proposta
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    disabled={respondMutation.isPending}
                    onClick={() => void handleRespond("in_review")}
                    className="bg-white border-amber-300 text-amber-900 hover:bg-amber-100 text-xs font-semibold gap-1.5"
                  >
                    <MessageSquare className="h-3.5 w-3.5" />
                    Solicitar Revisão
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    disabled={respondMutation.isPending}
                    onClick={() => void handleRespond("rejected")}
                    className="text-rose-600 hover:bg-rose-50 text-xs font-semibold gap-1.5"
                  >
                    <XCircle className="h-3.5 w-3.5" />
                    Recusar
                  </Button>
                </div>
              </>
            )}
          </div>
        )}

        {/* Folha A4 Oficial */}
        <article className="bg-white rounded-2xl border border-slate-200/90 shadow-md overflow-hidden print:rounded-none print:border-0 print:shadow-none">
          <div
            className="h-3 w-full"
            style={{ backgroundColor: primaryColor }}
          />

          <div className="p-6 sm:p-10 space-y-8 print:p-6">
            <header className="flex flex-col sm:flex-row sm:items-start justify-between gap-6 border-b border-slate-200 pb-6">
              <div className="flex items-start gap-4">
                {proposal.branding.logoUrl ? (
                  <img
                    src={proposal.branding.logoUrl}
                    alt={proposal.branding.companyName}
                    className="h-16 w-24 object-contain rounded-lg border border-slate-100 p-1 bg-white shrink-0"
                  />
                ) : (
                  <div
                    className="flex h-16 w-16 shrink-0 items-center justify-center rounded-xl text-white font-black text-xl shadow-xs"
                    style={{ backgroundColor: primaryColor }}
                  >
                    {proposal.branding.companyName.slice(0, 2).toUpperCase()}
                  </div>
                )}

                <div className="space-y-1">
                  <h2 className="text-lg font-extrabold text-slate-900 tracking-tight">
                    {proposal.branding.companyName}
                  </h2>
                  {proposal.branding.documentNumber && (
                    <p className="text-xs font-mono text-slate-500">
                      {onlyDigits(proposal.branding.documentNumber).length > 11
                        ? "CNPJ"
                        : "CPF"}
                      : {formatDocumentDisplay(proposal.branding.documentNumber)}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    {proposal.branding.phone && (
                      <span className="flex items-center gap-1">
                        <Phone className="h-3 w-3" />
                        {formatPhoneDisplay(proposal.branding.phone)}
                      </span>
                    )}
                    {proposal.branding.email && (
                      <span className="flex items-center gap-1">
                        <Mail className="h-3 w-3" />
                        {proposal.branding.email}
                      </span>
                    )}
                  </div>
                  {proposal.branding.address && (
                    <p className="text-xs text-slate-500 flex items-center gap-1">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {proposal.branding.address}
                    </p>
                  )}
                </div>
              </div>

              <div className="sm:text-right space-y-1 shrink-0">
                <span
                  className="inline-block rounded-md px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: primaryColor }}
                >
                  Proposta Comercial
                </span>
                <p className="font-mono text-base font-black text-slate-900 pt-1">
                  {proposal.code}
                </p>
                <p className="text-xs text-slate-500">
                  Emissão: {formatShortDatePtBr(proposal.createdAt)}
                </p>
              </div>
            </header>

            <section className="grid grid-cols-1 sm:grid-cols-12 gap-4 rounded-xl bg-slate-50/80 border border-slate-200/80 p-5">
              <div className="sm:col-span-7 space-y-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Objeto / Obra Orçada
                </span>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 leading-snug">
                  {proposal.title}
                </h3>
                {proposal.description && (
                  <p className="text-xs text-slate-600">{proposal.description}</p>
                )}
              </div>

              <div className="sm:col-span-5 space-y-1 sm:border-l sm:border-slate-200 sm:pl-4">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                  Preparado Para (Cliente)
                </span>
                <p className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-slate-400 shrink-0" />
                  <span>{proposal.client.name}</span>
                </p>
                {proposal.client.companyName && (
                  <p className="text-xs text-slate-600">
                    {proposal.client.companyName}
                  </p>
                )}
                {proposal.client.phone && (
                  <p className="text-xs text-slate-500">
                    {formatPhoneDisplay(proposal.client.phone)}
                  </p>
                )}
              </div>
            </section>

            <section className="space-y-6">
              {(["labor", "material", "subcontract"] as const).map(
                (typeKey) => {
                  const groupItems = groupedItems[typeKey]
                  if (groupItems.length === 0) return null
                  const meta = SECTION_META[typeKey]
                  const groupSubtotal = groupItems.reduce(
                    (sum, i) => sum + i.subtotal,
                    0
                  )

                  return (
                    <div
                      key={typeKey}
                      className="space-y-2.5 break-inside-avoid"
                    >
                      <div className="flex items-center justify-between border-b border-slate-200 pb-1.5">
                        <Badge
                          variant="outline"
                          className={`text-[11px] font-bold ${meta.badgeClass}`}
                        >
                          {meta.title}
                        </Badge>
                        <span className="font-mono text-xs font-bold text-slate-800">
                          Subtotal: {formatCurrency(groupSubtotal)}
                        </span>
                      </div>

                      <div className="rounded-xl border border-slate-200 overflow-x-auto">
                        <table className="w-full text-left text-xs min-w-[480px]">
                          <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                            <tr>
                              <th className="p-3 w-[22%]">Ambiente</th>
                              <th className="p-3">Descrição</th>
                              <th className="p-3 text-center w-24">Qtd.</th>
                              <th className="p-3 text-right w-28">Unitário</th>
                              <th className="p-3 text-right w-28">Subtotal</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {groupItems.map((item) => (
                              <tr key={item.id}>
                                <td className="p-3 text-slate-600 font-medium">
                                  {item.environment || "Geral"}
                                </td>
                                <td className="p-3 font-semibold text-slate-900">
                                  {item.itemName}
                                </td>
                                <td className="p-3 text-center font-mono text-slate-700">
                                  {item.quantity} {item.unitCode}
                                </td>
                                <td className="p-3 text-right font-mono text-slate-600">
                                  {formatCurrency(item.unitSalePrice)}
                                </td>
                                <td className="p-3 text-right font-mono font-bold text-slate-900">
                                  {formatCurrency(item.subtotal)}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )
                }
              )}
            </section>

            <section className="break-inside-avoid rounded-xl border border-slate-200 bg-slate-50/70 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-4 text-xs">
                {proposal.discountAmount > 0 && (
                  <div>
                    <span className="text-slate-500 block">Desconto</span>
                    <strong className="font-mono text-rose-600">
                      -{formatCurrency(proposal.discountAmount)}
                    </strong>
                  </div>
                )}
                {proposal.bdiAmount > 0 && (
                  <div>
                    <span className="text-slate-500 block">
                      BDI ({proposal.bdiPercentage}%)
                    </span>
                    <strong className="font-mono text-slate-800">
                      {formatCurrency(proposal.bdiAmount)}
                    </strong>
                  </div>
                )}
                {proposal.surchargeAmount > 0 && (
                  <div>
                    <span className="text-slate-500 block">Acréscimo</span>
                    <strong className="font-mono text-slate-800">
                      {formatCurrency(proposal.surchargeAmount)}
                    </strong>
                  </div>
                )}
              </div>

              <div
                className="rounded-xl px-5 py-3 text-white flex items-baseline justify-between sm:justify-end gap-4 shadow-xs"
                style={{ backgroundColor: primaryColor }}
              >
                <span className="text-xs font-bold uppercase tracking-wider opacity-90">
                  Investimento Total:
                </span>
                <span className="text-xl sm:text-2xl font-black font-mono">
                  {formatCurrency(proposal.totalAmount)}
                </span>
              </div>
            </section>

            <section className="break-inside-avoid space-y-4 pt-2 border-t border-slate-200">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    Prazo de Execução
                  </span>
                  <p className="font-semibold text-slate-800">
                    {proposal.executionDeadline}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <CreditCard className="h-3 w-3" />
                    Pagamento
                  </span>
                  <p className="font-semibold text-slate-800">
                    {proposal.paymentTerms}
                  </p>
                </div>

                <div className="rounded-lg border border-slate-200 p-3 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    Validade
                  </span>
                  <p className="font-semibold text-slate-800 font-mono">
                    Até {formatShortDatePtBr(proposal.validUntil)}
                  </p>
                </div>
              </div>

              {proposal.termsAndConditions && (
                <div className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 space-y-1.5">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                    Termos, Condições Gerais e Garantias
                  </h4>
                  <p className="text-xs text-slate-600 whitespace-pre-line leading-relaxed">
                    {proposal.termsAndConditions}
                  </p>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-8 pt-6 text-center text-xs text-slate-600">
                <div>
                  <div className="h-16 flex items-end justify-center pb-1.5">
                    {proposal.signatureUrl && (
                      <img
                        src={proposal.signatureUrl}
                        alt={
                          proposal.signatureName ||
                          proposal.branding.companyName
                        }
                        className="max-h-14 max-w-[220px] object-contain"
                      />
                    )}
                  </div>
                  <div className="border-t border-slate-300 pt-2">
                    <p className="font-bold text-slate-800">
                      {proposal.signatureName || proposal.branding.companyName}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      {proposal.signerRole || proposal.branding.companyName}
                    </p>
                  </div>
                </div>
                <div>
                  <div className="h-16" />
                  <div className="border-t border-slate-300 pt-2">
                    <p className="font-bold text-slate-800">
                      {proposal.client.name || "De Acordo - Cliente"}
                    </p>
                    <p className="text-[11px] text-slate-400">
                      Aprovação do Contratante / Data
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </div>
        </article>
      </div>
    </div>
  )
}

export default PublicBudgetPage
