import React, { useEffect, useRef, useState } from "react"
import {
  AlertCircle,
  Building2,
  FileCheck2,
  FileText,
  Mail,
  MapPin,
  Palette,
  PenTool,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react"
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
  useUpdateCurrentTenant,
  useUpdateTenantSettings,
} from "@/hooks/api/useTenancy"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { BRAND_COLOR_PRESETS } from "@/types/branding"

export function BrandIdentityFormTab() {
  const { toast } = useToast()
  const { data: currentTenant, isLoading } = useCurrentTenant()
  const updateSettingsMutation = useUpdateTenantSettings()
  const updateTenantMutation = useUpdateCurrentTenant()

  const [companyName, setCompanyName] = useState("")
  const [legalName, setLegalName] = useState("")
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
    setCompanyName(s?.companyName || currentTenant.name || "")
    setLegalName(s?.legalName || "")
    setDocumentNumber(s?.documentNumber || "")
    setPhone(s?.phone || "")
    setWhatsapp(s?.whatsapp || "")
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
    if (!companyName.trim()) {
      toast({
        variant: "destructive",
        title: "Nome fantasia obrigatório",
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
      : Math.max(0, toleranceNum)

    try {
      await updateSettingsMutation.mutateAsync({
        companyName: companyName.trim(),
        legalName: legalName.trim() || null,
        documentNumber: documentNumber.trim() || null,
        phone: phone.trim() || null,
        whatsapp: whatsapp.trim() || phone.trim() || null,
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

      if (currentTenant && currentTenant.name !== companyName.trim()) {
        await updateTenantMutation.mutateAsync({ name: companyName.trim() })
      }

      await useAuthStore.getState().refreshCurrentWorkspaceDetails()
      setSignatureError(null)
      toast({
        title: "Configurações atualizadas",
        description:
          "Identidade visual, assinatura oficial e políticas salvas no servidor.",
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

  const isSaving =
    updateSettingsMutation.isPending || updateTenantMutation.isPending

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <Card className="lg:col-span-7 border-slate-200/90 shadow-2xs bg-white">
          <CardHeader className="p-5 pb-3 border-b border-slate-100">
            <CardTitle className="text-base font-bold text-slate-900 flex items-center gap-2">
              <Building2 className="h-4 w-4 text-amber-600" />
              <span>Dados Comerciais, Assinatura &amp; Políticas</span>
            </CardTitle>
            <CardDescription className="text-xs">
              Configure o papel timbrado, assinatura obrigatória para propostas
              públicas e regras operacionais de medição.
            </CardDescription>
          </CardHeader>

          <CardContent className="p-5">
            <form onSubmit={handleSubmit} className="space-y-5">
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
                  <label className="text-xs font-semibold text-slate-700">
                    CNPJ ou CPF
                  </label>
                  <Input
                    value={documentNumber}
                    disabled={isSaving}
                    onChange={(e) => setDocumentNumber(e.target.value)}
                    placeholder="00.000.000/0001-00"
                    className="h-9 text-xs font-mono"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Telefone Comercial
                  </label>
                  <Input
                    value={phone}
                    disabled={isSaving}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="(11) 3333-4444"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    WhatsApp
                  </label>
                  <Input
                    value={whatsapp}
                    disabled={isSaving}
                    onChange={(e) => setWhatsapp(e.target.value)}
                    placeholder="(11) 99999-9999"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    E-mail Comercial
                  </label>
                  <Input
                    type="email"
                    value={email}
                    disabled={isSaving}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="orcamentos@empresa.com.br"
                    className="h-9 text-xs"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">
                    Endereço / Área de Atendimento
                  </label>
                  <Input
                    value={address}
                    disabled={isSaving}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="Rua Exemplo, 100 - São Paulo/SP"
                    className="h-9 text-xs"
                  />
                </div>
              </div>

              {/* Assinatura Digital Oficial */}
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

              {/* Cor Primária */}
              <div className="space-y-2 pt-1">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Palette className="h-3.5 w-3.5 text-slate-400" />
                  <span>Cor Principal da Marca (Papel Timbrado)</span>
                </label>

                <div className="flex flex-wrap items-center gap-2">
                  {BRAND_COLOR_PRESETS.map((preset) => {
                    const isSelected =
                      primaryColor.toLowerCase() === preset.hex.toLowerCase()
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
                            ? "border-slate-900 bg-slate-900 text-white shadow-2xs"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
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

              {/* Termos Padrão */}
              <div className="space-y-1.5 pt-1">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <FileCheck2 className="h-3.5 w-3.5 text-slate-400" />
                  <span>Termos e Condições Padrão dos Orçamentos</span>
                </label>
                <Textarea
                  rows={4}
                  value={defaultTerms}
                  disabled={isSaving}
                  onChange={(e) => setDefaultTerms(e.target.value)}
                  placeholder="Informe cláusulas de garantia, prazo de validade e condições gerais..."
                  className="text-xs leading-relaxed"
                />
              </div>

              <div className="flex justify-end pt-2 border-t border-slate-100">
                <Button
                  type="submit"
                  disabled={isSaving}
                  className="gap-2 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs h-10 px-5 shadow-xs"
                >
                  <Save className="h-4 w-4 text-amber-400" />
                  <span>
                    {isSaving
                      ? "Salvando Configurações..."
                      : "Salvar Configurações"}
                  </span>
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Mini Preview ao Vivo */}
        <Card className="lg:col-span-5 border-slate-200/90 shadow-2xs bg-white sticky top-20">
          <CardHeader className="p-4 pb-3 border-b border-slate-100">
            <CardTitle className="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-2">
              <FileText className="h-3.5 w-3.5 text-amber-600" />
              <span>Preview ao Vivo do Cabeçalho Timbrado</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="p-4 bg-slate-100/70">
            <div className="rounded-lg border border-slate-200 bg-white shadow-sm overflow-hidden">
              <div
                className="h-2.5 w-full transition-colors"
                style={{ backgroundColor: primaryColor }}
              />

              <div className="p-5 space-y-4">
                <div className="flex items-start justify-between gap-3 border-b border-slate-200 pb-4">
                  <div className="flex items-center gap-3 min-w-0">
                    {logoUrl ? (
                      <img
                        src={logoUrl}
                        alt="Logo Preview"
                        className="h-12 w-16 object-contain rounded border border-slate-100 p-1 bg-white shrink-0"
                      />
                    ) : (
                      <div
                        className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg text-white font-black text-base"
                        style={{ backgroundColor: primaryColor }}
                      >
                        {(companyName || "MP").slice(0, 2).toUpperCase()}
                      </div>
                    )}

                    <div className="min-w-0">
                      <h4 className="font-bold text-slate-900 text-sm truncate">
                        {companyName || "Nome da Sua Empresa"}
                      </h4>
                      <p className="text-[11px] font-mono text-slate-500">
                        {documentNumber || "00.000.000/0001-00"}
                      </p>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[10px] text-slate-500 mt-1">
                        {phone && (
                          <span className="flex items-center gap-1">
                            <Phone className="h-2.5 w-2.5" />
                            {phone}
                          </span>
                        )}
                        {email && (
                          <span className="flex items-center gap-1 truncate">
                            <Mail className="h-2.5 w-2.5" />
                            {email}
                          </span>
                        )}
                      </div>
                      {address && (
                        <p className="text-[10px] text-slate-400 flex items-center gap-1 mt-0.5 truncate">
                          <MapPin className="h-2.5 w-2.5 shrink-0" />
                          <span className="truncate">{address}</span>
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <span
                      className="inline-block rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white"
                      style={{ backgroundColor: primaryColor }}
                    >
                      Proposta
                    </span>
                    <p className="text-[11px] font-mono font-bold text-slate-800 mt-1">
                      ORC-2026-001
                    </p>
                  </div>
                </div>

                {signatureUrl && (
                  <div className="pt-2 flex flex-col items-center text-center border-t border-slate-100">
                    <img
                      src={signatureUrl}
                      alt="Preview Assinatura"
                      className="max-h-12 w-auto object-contain"
                    />
                    <div className="w-40 border-t border-slate-300 mt-1 pt-1">
                      <p className="text-[10px] font-bold text-slate-800">
                        {signerName || "Responsável"}
                      </p>
                      {signerRole && (
                        <p className="text-[9px] text-slate-500">{signerRole}</p>
                      )}
                    </div>
                  </div>
                )}

                {defaultTerms && (
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-[9px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Termos Pré-configurados:
                    </span>
                    <p className="text-[10px] text-slate-500 whitespace-pre-line line-clamp-3">
                      {defaultTerms}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
