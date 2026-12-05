import { useState } from "react"
import {
  Building2,
  Camera,
  CheckCircle2,
  Eye,
  FileSpreadsheet,
  Mail,
  MapPin,
  PenTool,
  Phone,
  Ruler,
  ShieldCheck,
} from "lucide-react"
import { formatCurrency } from "@/utils/calculations"
import {
  formatDocumentDisplay,
  formatPhoneDisplay,
  onlyDigits,
} from "@/utils/masks"

export type DocumentPreviewMode = "budget" | "measurement"

interface DocumentLivePreviewProps {
  companyName: string
  legalName?: string
  documentNumber?: string
  phone?: string
  whatsapp?: string
  email?: string
  address?: string
  logoUrl?: string
  signatureUrl?: string
  signerName?: string
  signerRole?: string
  primaryColor: string
  defaultTerms?: string
  elasticTolerance?: number
  requireEvidence?: boolean
  defaultMode?: DocumentPreviewMode
}

const PREVIEW_ITEMS = [
  {
    name: "Bancada Cozinha Ilha — Quartzo Calacatta",
    detail: "Acabamento reto 4cm · Cozinha",
    qty: "4,20 m²",
    unitPrice: 1450,
    subtotal: 6090,
  },
  {
    name: "Rodobanca & Acabamento Meia Esquadria",
    detail: "Polimento em borda aparente · Cozinha",
    qty: "8,50 ml",
    unitPrice: 220,
    subtotal: 1870,
  },
]

const SERVICES_SUBTOTAL = 7960
const EXTRA_COSTS_SUBTOTAL = 450
const GRAND_TOTAL = SERVICES_SUBTOTAL + EXTRA_COSTS_SUBTOTAL

export function DocumentLivePreview({
  companyName,
  legalName,
  documentNumber,
  phone,
  whatsapp,
  email,
  address,
  logoUrl,
  signatureUrl,
  signerName,
  signerRole,
  primaryColor,
  defaultTerms,
  elasticTolerance = 5,
  requireEvidence = false,
  defaultMode = "budget",
}: DocumentLivePreviewProps) {
  const [mode, setMode] = useState<DocumentPreviewMode>(defaultMode)

  const resolvedCompanyName = companyName.trim() || "Sua Marmoraria / Empresa"
  const formattedDocument = documentNumber
    ? formatDocumentDisplay(documentNumber)
    : ""
  const documentLabel =
    onlyDigits(documentNumber).length > 11 ? "CNPJ" : "CPF"
  const formattedPhone = phone ? formatPhoneDisplay(phone) : ""
  const formattedWhatsapp = whatsapp ? formatPhoneDisplay(whatsapp) : ""
  const primaryContact = formattedPhone || formattedWhatsapp
  const accentColor = /^#[0-9a-fA-F]{6}$/.test(primaryColor)
    ? primaryColor
    : "#1E293B"

  const isBudget = mode === "budget"

  return (
    <div className="rounded-2xl border border-border bg-card shadow-card overflow-hidden">
      {/* Barra de controle do Preview */}
      <div className="px-4 py-3 bg-sidebar text-sidebar-foreground border-b border-sidebar-border flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Eye className="h-4 w-4 text-amber-400" />
          <div>
            <span className="text-xs font-bold block leading-tight">
              Preview ao Vivo
            </span>
            <span className="text-[10px] text-slate-400 block">
              Simulação de documento emitido ao cliente
            </span>
          </div>
        </div>

        <div className="inline-flex items-center rounded-lg bg-slate-800 p-0.5 border border-slate-700">
          <button
            type="button"
            onClick={() => setMode("budget")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
              isBudget
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <FileSpreadsheet className="h-3 w-3" />
            <span>Orçamento</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("measurement")}
            className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-semibold transition-all ${
              !isBudget
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-300 hover:text-white"
            }`}
          >
            <Ruler className="h-3 w-3" />
            <span>Medição</span>
          </button>
        </div>
      </div>

      {/* Folha Simulada */}
      <div className="bg-muted/60 p-3 sm:p-4">
        <div
          data-paper="true"
          className="rounded-xl border border-slate-200 bg-white shadow-xs overflow-hidden text-slate-800"
        >
          <div className="h-1.5 w-full" style={{ backgroundColor: accentColor }} />

          <div className="p-4 space-y-4">
            {/* Cabeçalho */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
              <div className="flex items-start gap-3 min-w-0">
                {logoUrl ? (
                  <img
                    src={logoUrl}
                    alt={resolvedCompanyName}
                    className="h-12 w-12 rounded-xl object-contain border border-slate-200 bg-white p-1 shrink-0"
                  />
                ) : (
                  <div
                    className="h-12 w-12 rounded-xl flex items-center justify-center text-white font-bold text-lg shrink-0"
                    style={{ backgroundColor: accentColor }}
                  >
                    {resolvedCompanyName.charAt(0).toUpperCase()}
                  </div>
                )}

                <div className="min-w-0 space-y-0.5">
                  <h4 className="text-sm font-extrabold text-slate-900 truncate">
                    {resolvedCompanyName}
                  </h4>
                  {legalName?.trim() && (
                    <p className="text-[10px] text-slate-500 truncate">
                      {legalName.trim()}
                    </p>
                  )}
                  {formattedDocument && (
                    <p className="text-[10px] font-mono text-slate-500">
                      {documentLabel}: {formattedDocument}
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-slate-500 pt-0.5">
                    {primaryContact && (
                      <span className="inline-flex items-center gap-1">
                        <Phone className="h-2.5 w-2.5" />
                        {primaryContact}
                      </span>
                    )}
                    {email?.trim() && (
                      <span className="inline-flex items-center gap-1 truncate max-w-[160px]">
                        <Mail className="h-2.5 w-2.5 shrink-0" />
                        {email.trim()}
                      </span>
                    )}
                  </div>
                  {address?.trim() && (
                    <p className="text-[10px] text-slate-400 flex items-center gap-1 truncate">
                      <MapPin className="h-2.5 w-2.5 shrink-0" />
                      <span className="truncate">{address.trim()}</span>
                    </p>
                  )}
                </div>
              </div>

              <div className="sm:text-right shrink-0 space-y-0.5">
                <span
                  className="inline-block rounded px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white"
                  style={{ backgroundColor: accentColor }}
                >
                  {isBudget ? "Proposta Comercial" : "Boletim de Medição"}
                </span>
                <p className="font-mono text-xs font-black text-slate-900">
                  {isBudget ? "ORC-2026-0042" : "MED-2026-0018"}
                </p>
                <p className="text-[10px] text-slate-400">Emissão: Hoje</p>
              </div>
            </div>

            {/* Dados da Obra e Cliente Fictícios */}
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 rounded-lg bg-slate-50 border border-slate-200/80 p-3">
              <div className="sm:col-span-7 space-y-0.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
                  {isBudget ? "Objeto / Obra Orçada" : "Obra Vinculada"}
                </span>
                <p className="text-xs font-bold text-slate-900 leading-snug">
                  Residência Villa Verde — Cozinha & Área Gourmet
                </p>
                {!isBudget && (
                  <div className="flex flex-wrap items-center gap-1.5 pt-1">
                    <span className="inline-flex items-center gap-1 rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[9px] font-semibold text-slate-700">
                      <ShieldCheck className="h-2.5 w-2.5 text-amber-600" />
                      Tolerância: {elasticTolerance}%
                    </span>
                    <span className="inline-flex items-center gap-1 rounded bg-white border border-slate-200 px-1.5 py-0.5 text-[9px] font-semibold text-slate-700">
                      <Camera className="h-2.5 w-2.5 text-blue-600" />
                      {requireEvidence ? "Foto obrigatória" : "Foto sob auditoria"}
                    </span>
                  </div>
                )}
              </div>

              <div className="sm:col-span-5 space-y-0.5 sm:border-l sm:border-slate-200 sm:pl-2.5">
                <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block">
                  Cliente
                </span>
                <p className="text-[11px] font-bold text-slate-900 flex items-center gap-1">
                  <Building2 className="h-3 w-3 text-slate-400 shrink-0" />
                  <span className="truncate">Construtora Horizonte</span>
                </p>
                <p className="text-[10px] text-slate-500">(11) 98765-4321</p>
              </div>
            </div>

            {/* Itens / Serviços Fictícios */}
            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <div
                className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-white flex items-center justify-between"
                style={{ backgroundColor: accentColor }}
              >
                <span>Serviços e Materiais</span>
                <span>Total</span>
              </div>

              <div className="divide-y divide-slate-100">
                {PREVIEW_ITEMS.map((item) => (
                  <div
                    key={item.name}
                    className="px-3 py-2 flex items-start justify-between gap-2 text-[11px]"
                  >
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-900 truncate">
                        {item.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {item.qty} × {formatCurrency(item.unitPrice)} · {item.detail}
                      </p>
                    </div>
                    <span className="font-mono font-bold text-slate-800 shrink-0">
                      {formatCurrency(item.subtotal)}
                    </span>
                  </div>
                ))}

                <div className="px-3 py-1.5 bg-slate-50/70 flex items-center justify-between text-[10px] text-slate-600">
                  <span>
                    {isBudget
                      ? "Extras / Deslocamento e Instalação"
                      : "Custos Operacionais (Frete / Diária)"}
                  </span>
                  <span className="font-mono font-semibold text-slate-700">
                    {formatCurrency(EXTRA_COSTS_SUBTOTAL)}
                  </span>
                </div>
              </div>

              <div className="px-3 py-2 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                  {isBudget ? "Valor Global da Proposta" : "Total da Medição"}
                </span>
                <span
                  className="font-mono text-sm font-black"
                  style={{ color: accentColor }}
                >
                  {formatCurrency(GRAND_TOTAL)}
                </span>
              </div>
            </div>

            {/* Políticas & Termos */}
            <div className="rounded-lg border border-slate-200/80 bg-slate-50/60 p-2.5 space-y-1">
              <span className="text-[9px] font-bold uppercase tracking-wider text-slate-500 block">
                {isBudget ? "Condições Gerais & Termos" : "Observações & Termos de Aceite"}
              </span>
              <p className="text-[10px] text-slate-600 whitespace-pre-line leading-relaxed line-clamp-4">
                {defaultTerms?.trim() ||
                  "Validade desta proposta de 15 dias úteis. Prazos de entrega iniciam após conferência técnica e aprovação."}
              </p>
            </div>

            {/* Assinatura Oficial */}
            <div className="pt-1 flex items-end justify-between gap-4 border-t border-slate-100">
              <div className="text-[10px] text-slate-400 flex items-center gap-1">
                <CheckCircle2 className="h-3 w-3 text-emerald-500 shrink-0" />
                <span>Documento validado pelo MediPro</span>
              </div>

              <div className="w-44 text-center space-y-1">
                {signatureUrl ? (
                  <img
                    src={signatureUrl}
                    alt="Assinatura oficial"
                    className="h-9 max-w-[140px] object-contain mx-auto"
                  />
                ) : (
                  <div className="h-9 rounded border border-dashed border-slate-200 bg-slate-50 flex items-center justify-center text-[9px] text-slate-400 gap-1">
                    <PenTool className="h-2.5 w-2.5" />
                    <span>Sem assinatura</span>
                  </div>
                )}
                <div className="border-t border-slate-300 pt-1">
                  <p className="text-[10px] font-bold text-slate-800 truncate">
                    {signerName?.trim() || "Responsável Técnico"}
                  </p>
                  <p className="text-[9px] text-slate-500 truncate">
                    {signerRole?.trim() || "Diretoria / Engenharia"}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
