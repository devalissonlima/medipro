import React, { useEffect, useRef, useState } from "react"
import {
  AlertCircle,
  Building2,
  FileCheck2,
  Palette,
  PenTool,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react"
import { DocumentLivePreview } from "@/components/shared/DocumentLivePreview"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { Textarea } from "@/components/ui/textarea"
import { useToast } from "@/components/ui/use-toast"
import {
  useCurrentTenant,
  useUpdateTenantSettings,
} from "@/hooks/api/useTenancy"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { BRAND_COLOR_PRESETS } from "@/types/branding"
import {
  detectDocumentType,
  isValidDocumentDigits,
  isValidPhoneDigits,
  maskDocument,
  maskPhone,
  onlyDigits,
  type DocumentMaskType,
} from "@/utils/masks"

export type BrandSettingsSection =
  | "branding"
  | "signature"
  | "policies"
  | "all"

interface BrandIdentityFormTabProps {
  section?: BrandSettingsSection
}

const SECTION_HEADER_META: Record<
  BrandSettingsSection,
  { title: string; description: string; submitLabel: string }
> = {
  branding: {
    title: "Personalização & Identidade Visual",
    description:
      "Logotipo, paleta da marca e dados comerciais exibidos nos orçamentos e medições.",
    submitLabel: "Salvar Personalização",
  },
  signature: {
    title: "Assinatura Digital Oficial",
    description:
      "Configure a imagem de assinatura (PNG ou SVG) e identificação do responsável técnico.",
    submitLabel: "Salvar Assinatura",
  },
  policies: {
    title: "Políticas Operacionais & Termos Padrão",
    description:
      "Defina trava elástica de medição, obrigatoriedade de fotos e cláusulas padrão das propostas.",
    submitLabel: "Salvar Políticas e Termos",
  },
  all: {
    title: "Dados Comerciais, Assinatura & Políticas",
    description:
      "Configure o papel timbrado, assinatura obrigatória para propostas públicas e regras operacionais de medição.",
    submitLabel: "Salvar Configurações",
  },
}

export function BrandIdentityFormTab({
  section = "all",
}: BrandIdentityFormTabProps) {
  const { toast } = useToast()
  const { data: currentTenant, isLoading } = useCurrentTenant()
  const updateSettingsMutation = useUpdateTenantSettings()

  const [companyName, setCompanyName] = useState("")
  const [legalName, setLegalName] = useState("")
  const [documentType, setDocumentType] = useState<DocumentMaskType>("cnpj")
  const [documentNumber, setDocumentNumber] = useState("")
  const [phone, setPhone] = useState("")
  const [whatsapp, setWhatsapp] = useState("")
  const [email, setEmail] = useState("")
  const [address, setAddress] = useState("")
  const [logoUrl, setLogoUrl] = useState("")
  const [signatureUrl, setSignatureUrl] = useState("")
  const [signerName, setSignerName] = useState("")
  const [signerRole, setSignerRole] = useState("")
  const [primaryColor, setPrimaryColor] = useState("#0f172a")
  const [defaultTerms, setDefaultTerms] = useState("")
  const [elasticTolerance, setElasticTolerance] = useState("10")
  const [requireEvidence, setRequireEvidence] = useState(false)
  const [signatureError, setSignatureError] = useState<string | null>(null)

  const fileInputRef = useRef<HTMLInputElement>(null)
  const signatureInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const s = currentTenant?.settings
    if (!currentTenant) return
    const resolvedDocType = detectDocumentType(s?.documentNumber, "cnpj")
    setCompanyName(s?.companyName || currentTenant.name || "")
    setLegalName(s?.legalName || "")
    setDocumentType(resolvedDocType)
    setDocumentNumber(maskDocument(s?.documentNumber || "", resolvedDocType))
    setPhone(maskPhone(s?.phone || ""))
    setWhatsapp(maskPhone(s?.whatsapp || ""))
    setEmail(s?.email || "")
    setAddress(s?.address || "")
    setLogoUrl(s?.logoUrl || "")
    setSignatureUrl(s?.signatureUrl || "")
    setSignerName(s?.signerName || "")
    setSignerRole(s?.signerRole || "")
    setPrimaryColor(s?.primaryColor || "#0f172a")
    setDefaultTerms(s?.defaultTerms || "")
    setElasticTolerance(
      String(s?.elasticLockTolerancePercentage ?? 10)
    )
    setRequireEvidence(Boolean(s?.requireMeasurementEvidence))
    setSignatureError(null)
  }, [currentTenant])

  const handleDocumentTypeChange = (nextType: DocumentMaskType) => {
    setDocumentType(nextType)
    setDocumentNumber((prev) => maskDocument(prev, nextType))
  }

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    if (file.size > 2 * 1024 * 1024) {
      toast({
        variant: "destructive",
        title: "Arquivo muito grande",
        description: "O logotipo deve ter no máximo 2 MB.",
      })
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setLogoUrl(reader.result)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    const lower = file.name.toLowerCase()
    const isPng = file.type === "image/png" || lower.endsWith(".png")
    const isSvg = file.type === "image/svg+xml" || lower.endsWith(".svg")

    if (!isPng && !isSvg) {
      setSignatureError("Formato inválido. Envie PNG ou SVG.")
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setSignatureError("A imagem da assinatura deve ter no máximo 2 MB.")
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setSignatureUrl(reader.result)
        setSignatureError(null)
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    const effectiveCompanyName =
      companyName.trim() ||
      currentTenant?.settings?.companyName ||
      currentTenant?.name ||
      ""

    if (!effectiveCompanyName) {
      toast({
        variant: "destructive",
        title: "Nome fantasia obrigatório",
        description: "Preencha o Nome Fantasia na aba Personalização.",
      })
      return
    }

    if (
      onlyDigits(documentNumber).length > 0 &&
      !isValidDocumentDigits(documentNumber, documentType)
    ) {
      toast({
        variant: "destructive",
        title: "Documento inválido",
        description:
          documentType === "cpf"
            ? "O CPF informado deve possuir 11 dígitos."
            : "O CNPJ informado deve possuir 14 dígitos.",
      })
      return
    }

    if (onlyDigits(phone).length > 0 && !isValidPhoneDigits(phone)) {
      toast({
        variant: "destructive",
        title: "Telefone comercial inválido",
        description: "Informe DDD + número válido (10 ou 11 dígitos).",
      })
      return
    }

    if (onlyDigits(whatsapp).length > 0 && !isValidPhoneDigits(whatsapp)) {
      toast({
        variant: "destructive",
        title: "WhatsApp inválido",
        description: "Informe DDD + número válido (10 ou 11 dígitos).",
      })
      return
    }

    if (signatureUrl.trim() && !signerName.trim()) {
      const msg =
        "O nome do signatário é obrigatório quando há uma assinatura oficial configurada."
      setSignatureError(msg)
      toast({
        variant: "destructive",
        title: "Nome do signatário obrigatório",
        description: msg,
      })
      return
    }

    const toleranceNum = parseFloat(elasticTolerance.replace(",", "."))
    const safeTolerance = Number.isNaN(toleranceNum)
      ? 10
      : Math.min(100, Math.max(0, toleranceNum))

    const cleanPhone = onlyDigits(phone) || null
    const cleanWhatsapp = onlyDigits(whatsapp) || cleanPhone
    const cleanDoc = onlyDigits(documentNumber) || null

    try {
      await updateSettingsMutation.mutateAsync({
        companyName: effectiveCompanyName,
        legalName: legalName.trim() || null,
        documentNumber: cleanDoc,
        phone: cleanPhone,
        whatsapp: cleanWhatsapp,
        email: email.trim() || null,
        address: address.trim() || null,
        logoUrl: logoUrl.trim() || null,
        signatureUrl: signatureUrl.trim() || null,
        signerName: signerName.trim() || null,
        signerRole: signerRole.trim() || null,
        primaryColor: primaryColor || "#0f172a",
        defaultTerms: defaultTerms.trim() || null,
        elasticLockTolerancePercentage: safeTolerance,
        requireMeasurementEvidence: requireEvidence,
      })

      await useAuthStore.getState().refreshCurrentWorkspaceDetails()
      setSignatureError(null)
      toast({
        title: "Configurações atualizadas",
        description: "As alterações foram gravadas no servidor.",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao salvar configurações",
        description: getApiErrorMessage(error),
      })
    }
  }

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Skeleton className="lg:col-span-7 h-[520px] rounded-xl" />
        <Skeleton className="lg:col-span-5 h-80 rounded-xl" />
      </div>
    )
  }

  const isSaving = updateSettingsMutation.isPending
  const showBranding = section === "branding" || section === "all"
  const showSignature = section === "signature" || section === "all"
  const showPolicies = section === "policies" || section === "all"
  const headerMeta = SECTION_HEADER_META[section]
  const parsedTolerance = parseFloat(elasticTolerance.replace(",", "."))
  const liveTolerance = Number.isNaN(parsedTolerance)
    ? 10
    : Math.min(100, Math.max(0, parsedTolerance))

  const HeaderIcon =
    section === "signature"
      ? PenTool
      : section === "policies"
        ? ShieldCheck
        : Building2

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7 border-slate-200/90 shadow-2xs bg-white">
          <CardHeader className="p-5 pb-3 border-b border-slate-100">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <HeaderIcon className="h-4 w-4 text-amber-600" />
              <span>{headerMeta.title}</span>
            </CardTitle>
            <CardDescription className="text-xs">
              {headerMeta.description}
            </CardDescription>
          </CardHeader>

          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="space-y-5">
              {showBranding && (
                <>
                  {/* Upload Logotipo */}
                  <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/70 flex flex-col sm:flex-row sm:items-center gap-4">
                    <div className="flex h-16 w-28 shrink-0 items-center justify-center rounded-lg border border-dashed border-slate-300 bg-white overflow-hidden">
                      {logoUrl ? (
                        <img
                          src={logoUrl}
                          alt="Logotipo da Empresa"
                          className="h-full w-full object-contain p-1.5"
                        />
                      ) : (
                        <span className="text-[10px] font-semibold text-slate-400 text-center px-2">
                          Sem Logotipo
                        </span>
                      )}
                    </div>

                    <div className="space-y-1.5 flex-1">
                      <label className="text-xs font-bold text-slate-700 block">
                        Logotipo Oficial
                      </label>
                      <p className="text-[11px] text-slate-500">
                        Envie PNG, JPG ou SVG de até 2 MB para o topo das propostas.
                      </p>
                      <Input
                        ref={fileInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                      />
                      <div className="flex flex-wrap items-center gap-2 pt-1">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSaving}
                          onClick={() => fileInputRef.current?.click()}
                          className="h-8 text-xs gap-1.5 bg-white border-slate-300"
                        >
                          <Upload className="h-3.5 w-3.5 text-slate-500" />
                          <span>{logoUrl ? "Trocar Logo" : "Enviar Logo"}</span>
                        </Button>
                        {logoUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isSaving}
                            onClick={() => setLogoUrl("")}
                            className="h-8 text-xs text-rose-600 hover:bg-rose-50 gap-1"
                          >
                            <X className="h-3.5 w-3.5" />
                            <span>Remover</span>
                          </Button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Nome Fantasia <span className="text-rose-500">*</span>
                      </label>
                      <Input
                        value={companyName}
                        disabled={isSaving}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ex: Mendes Engenharia & Obras"
                        className="h-9 text-xs"
                        required
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Razão Social (Opcional)
                      </label>
                      <Input
                        value={legalName}
                        disabled={isSaving}
                        onChange={(e) => setLegalName(e.target.value)}
                        placeholder="Ex: Mendes Engenharia LTDA"
                        className="h-9 text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <label className="text-xs font-semibold text-slate-700">
                          {documentType === "cpf" ? "CPF" : "CNPJ"}
                        </label>
                        <div className="inline-flex items-center rounded-md bg-slate-100 p-0.5 text-[10px] font-medium border border-slate-200">
                          <Button
                            type="button"
                            variant="unstyled"
                            size="auto"
                            disabled={isSaving}
                            onClick={() => handleDocumentTypeChange("cpf")}
                            className={`px-2 py-0.5 rounded transition-all ${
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
                            disabled={isSaving}
                            onClick={() => handleDocumentTypeChange("cnpj")}
                            className={`px-2 py-0.5 rounded transition-all ${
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
                        value={documentNumber}
                        disabled={isSaving}
                        maxLength={documentType === "cpf" ? 14 : 18}
                        onChange={(e) =>
                          setDocumentNumber(
                            maskDocument(e.target.value, documentType)
                          )
                        }
                        placeholder={
                          documentType === "cpf"
                            ? "000.000.000-00"
                            : "00.000.000/0001-00"
                        }
                        className="md:h-9 md:text-xs font-mono"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Telefone Comercial
                      </label>
                      <Input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={phone}
                        maxLength={15}
                        disabled={isSaving}
                        onChange={(e) => setPhone(maskPhone(e.target.value))}
                        placeholder="(11) 3333-4444"
                        className="md:h-9 md:text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        WhatsApp
                      </label>
                      <Input
                        type="tel"
                        inputMode="tel"
                        autoComplete="tel"
                        value={whatsapp}
                        maxLength={15}
                        disabled={isSaving}
                        onChange={(e) => setWhatsapp(maskPhone(e.target.value))}
                        placeholder="(11) 99999-9999"
                        className="md:h-9 md:text-xs"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        E-mail Comercial
                      </label>
                      <Input
                        type="email"
                        inputMode="email"
                        autoComplete="email"
                        value={email}
                        disabled={isSaving}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="orcamentos@empresa.com.br"
                        className="md:h-9 md:text-xs"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-semibold text-slate-700">
                        Endereço / Área de Atendimento
                      </label>
                      <Input
                        autoComplete="street-address"
                        value={address}
                        disabled={isSaving}
                        onChange={(e) => setAddress(e.target.value)}
                        placeholder="Rua Exemplo, 100 - São Paulo/SP"
                        className="md:h-9 md:text-xs"
                      />
                    </div>
                  </div>

                  {/* Cor Primária */}
                  <div className="space-y-2 pt-1">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <Palette className="h-3.5 w-3.5 text-slate-400" />
                      <span>Cor Principal da Marca (Papel Timbrado)</span>
                    </label>

                    <div className="flex flex-wrap items-center gap-2">
                      {BRAND_COLOR_PRESETS.map((preset) => {
                        const isSelected =
                          primaryColor.toLowerCase() ===
                          preset.hex.toLowerCase()
                        return (
                          <Button
                            key={preset.hex}
                            type="button"
                            variant="unstyled"
                            size="auto"
                            disabled={isSaving}
                            onClick={() => setPrimaryColor(preset.hex)}
                            className={`inline-flex items-center gap-2 rounded-lg border px-2.5 py-1.5 text-xs font-medium transition-all ${
                              isSelected
                                ? "border-primary bg-primary text-primary-foreground shadow-2xs font-semibold"
                                : "border-border bg-card text-foreground hover:bg-muted"
                            }`}
                          >
                            <span
                              className="h-3.5 w-3.5 rounded-full border border-white/40 shrink-0"
                              style={{ backgroundColor: preset.hex }}
                            />
                            <span>{preset.name}</span>
                          </Button>
                        )
                      })}

                      <label
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 cursor-pointer hover:bg-slate-50"
                        title="Escolher cor personalizada"
                      >
                        <Input
                          type="color"
                          value={primaryColor}
                          disabled={isSaving}
                          onChange={(e) => setPrimaryColor(e.target.value)}
                          className="h-5 w-5 cursor-pointer rounded border-0 bg-transparent p-0 shadow-none"
                        />
                        <span className="font-mono text-[11px] uppercase">
                          {primaryColor}
                        </span>
                      </label>
                    </div>
                  </div>
                </>
              )}

              {showSignature && (
                <div className="rounded-xl border border-amber-200 bg-amber-50/40 p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <PenTool className="h-4 w-4 text-amber-700" />
                      <span className="text-xs font-bold text-slate-900">
                        Assinatura Digital Oficial (PNG ou SVG)
                      </span>
                    </div>
                    <span className="text-[10px] font-semibold text-amber-800">
                      Obrigatória para enviar orçamentos
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
                    <div className="sm:col-span-5 h-20 rounded-lg border border-dashed border-slate-300 bg-white flex flex-col items-center justify-center p-2 overflow-hidden">
                      {signatureUrl ? (
                        <>
                          <img
                            src={signatureUrl}
                            alt="Assinatura Oficial"
                            className="max-h-12 w-auto object-contain"
                          />
                          {signerName && (
                            <span className="text-[10px] text-slate-600 truncate max-w-full mt-1">
                              {signerName}
                            </span>
                          )}
                        </>
                      ) : (
                        <span className="text-[10px] text-slate-400">
                          Nenhuma assinatura enviada
                        </span>
                      )}
                    </div>

                    <div className="sm:col-span-7 space-y-2">
                      <Input
                        ref={signatureInputRef}
                        type="file"
                        accept=".png,.svg,image/png,image/svg+xml"
                        onChange={handleSignatureUpload}
                        className="hidden"
                      />
                      <div className="flex flex-wrap gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          disabled={isSaving}
                          onClick={() => signatureInputRef.current?.click()}
                          className="h-8 text-xs gap-1.5 bg-white"
                        >
                          <Upload className="h-3.5 w-3.5 text-amber-600" />
                          <span>
                            {signatureUrl
                              ? "Trocar Assinatura"
                              : "Enviar Assinatura"}
                          </span>
                        </Button>
                        {signatureUrl && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            disabled={isSaving}
                            onClick={() => setSignatureUrl("")}
                            className="h-8 text-xs text-rose-600 hover:bg-rose-50 gap-1"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Remover</span>
                          </Button>
                        )}
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <Input
                          placeholder="Nome do signatário *"
                          value={signerName}
                          disabled={isSaving}
                          onChange={(e) => {
                            setSignerName(e.target.value)
                            if (signatureError && e.target.value.trim()) {
                              setSignatureError(null)
                            }
                          }}
                          className="h-8 text-xs bg-white"
                        />
                        <Input
                          placeholder="Cargo / CREA (ex: Engenheiro)"
                          value={signerRole}
                          disabled={isSaving}
                          onChange={(e) => setSignerRole(e.target.value)}
                          className="h-8 text-xs bg-white"
                        />
                      </div>
                    </div>
                  </div>

                  {signatureError && (
                    <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{signatureError}</span>
                    </p>
                  )}
                </div>
              )}

              {showPolicies && (
                <>
                  {/* Políticas de Medição */}
                  <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                    <div className="flex items-center gap-2">
                      <ShieldCheck className="h-4 w-4 text-emerald-600" />
                      <span className="text-xs font-bold text-slate-900">
                        Políticas Operacionais de Medição
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-center">
                      <div className="space-y-1">
                        <label className="text-xs font-semibold text-slate-700 block">
                          Tolerância da Trava Elástica (%)
                        </label>
                        <Input
                          type="number"
                          min="0"
                          max="100"
                          step="0.5"
                          value={elasticTolerance}
                          disabled={isSaving}
                          onChange={(e) => setElasticTolerance(e.target.value)}
                          className="h-9 text-xs font-mono bg-white"
                        />
                      </div>

                      <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2.5">
                        <div>
                          <p className="text-xs font-semibold text-slate-800">
                            Exigir foto/evidência por item
                          </p>
                          <p className="text-[10px] text-slate-500">
                            Bloqueia envio sem foto anexada
                          </p>
                        </div>
                        <Button
                          type="button"
                          size="sm"
                          variant={requireEvidence ? "default" : "outline"}
                          disabled={isSaving}
                          onClick={() => setRequireEvidence((prev) => !prev)}
                          className={`h-7 text-xs px-3 ${
                            requireEvidence
                              ? "bg-emerald-600 hover:bg-emerald-700 text-white"
                              : ""
                          }`}
                        >
                          {requireEvidence ? "Obrigatório" : "Opcional"}
                        </Button>
                      </div>
                    </div>
                  </div>

                  {/* Termos Padrão */}
                  <div className="space-y-1.5 pt-1">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <FileCheck2 className="h-3.5 w-3.5 text-slate-400" />
                      <span>Termos e Condições Padrão dos Orçamentos</span>
                    </label>
                    <Textarea
                      rows={5}
                      value={defaultTerms}
                      disabled={isSaving}
                      onChange={(e) => setDefaultTerms(e.target.value)}
                      placeholder="Informe cláusulas de garantia, prazo de validade e condições gerais..."
                      className="text-xs leading-relaxed"
                    />
                  </div>
                </>
              )}

              <div className="flex justify-end pt-3 border-t border-border">
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="w-full sm:w-auto min-h-11 md:min-h-0 gap-2 text-xs md:h-10 px-5"
                >
                  <Save className="h-4 w-4" strokeWidth={1.75} />
                  <span>
                    {isSaving ? "Salvando..." : headerMeta.submitLabel}
                  </span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <div className="lg:col-span-5 lg:sticky lg:top-6">
          <DocumentLivePreview
            key={section}
            companyName={companyName}
            legalName={legalName}
            documentNumber={documentNumber}
            phone={phone}
            whatsapp={whatsapp}
            email={email}
            address={address}
            logoUrl={logoUrl}
            signatureUrl={signatureUrl}
            signerName={signerName}
            signerRole={signerRole}
            primaryColor={primaryColor}
            defaultTerms={defaultTerms}
            elasticTolerance={liveTolerance}
            requireEvidence={requireEvidence}
            defaultMode={section === "policies" ? "measurement" : "budget"}
          />
        </div>
      </div>
    </div>
  )
}
