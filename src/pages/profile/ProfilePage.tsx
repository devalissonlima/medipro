import React, { useEffect, useRef, useState } from "react"
import { useNavigate } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  CreditCard,
  KeyRound,
  LogOut,
  Mail,
  Palette,
  PenTool,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  Upload,
  User as UserIcon,
} from "lucide-react"
import { BrandIdentityFormTab } from "@/components/shared/BrandIdentityFormTab"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
import { Badge } from "@/components/ui/badge"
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
import { useToast } from "@/components/ui/use-toast"
import {
  useAuthMe,
  useRequestMfaDisableCodeMutation,
  useUpdateMfaMutation,
} from "@/hooks/api/useAuth"
import {
  useCurrentTenant,
  useUpdateTenantSettings,
} from "@/hooks/api/useTenancy"
import { useSmartBack } from "@/hooks/useSmartBack"
import { formatPhoneDisplay } from "@/utils/masks"
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate()
  const goBack = useSmartBack("/")
  const { toast } = useToast()

  const { user, logout, refreshCurrentWorkspaceDetails } = useAuthStore()
  const { data: authMe, isLoading: isLoadingAuthMe } = useAuthMe()
  const { data: currentTenant, isLoading: isLoadingTenant } =
    useCurrentTenant()

  const updateSettingsMutation = useUpdateTenantSettings()
  const requestMfaDisableCodeMutation = useRequestMfaDisableCodeMutation()
  const updateMfaMutation = useUpdateMfaMutation()

  const isSolo = user?.role === "SOLO"
  const canEditCompanySignature =
    user?.role === "MANAGER" || user?.role === "SOLO" || user?.role === "MASTER"

  const [activeTab, setActiveTab] = useState<"account" | "branding">("account")

  // Assinatura Oficial (MANAGER/SOLO/MASTER via tenant_settings)
  const [signatureUrl, setSignatureUrl] = useState("")
  const [signatureName, setSignatureName] = useState("")
  const [signerRole, setSignerRole] = useState("")
  const [signatureError, setSignatureError] = useState<string | null>(null)

  // Segurança MFA (authentication-api)
  const [mfaPassword, setMfaPassword] = useState("")
  const [mfaCode, setMfaCode] = useState("")
  const [disableCodeSent, setDisableCodeSent] = useState(false)

  const signatureFileInputRef = useRef<HTMLInputElement>(null)
  const signatureNameInputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const s = currentTenant?.settings
    if (s) {
      setSignatureUrl(s.signatureUrl || "")
      setSignatureName(s.signerName || "")
      setSignerRole(s.signerRole || "")
      setSignatureError(null)
    }
  }, [currentTenant?.settings])

  const handleLogout = async () => {
    await logout()
    navigate("/login", { replace: true })
  }

  const handleSignatureUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    e.target.value = ""
    if (!file) return

    const fileNameLower = file.name.toLowerCase()
    const isPng = file.type === "image/png" || fileNameLower.endsWith(".png")
    const isSvg =
      file.type === "image/svg+xml" || fileNameLower.endsWith(".svg")

    if (!isPng && !isSvg) {
      setSignatureError("Formato inválido. Envie apenas imagem PNG ou SVG.")
      return
    }

    if (file.size > 2 * 1024 * 1024) {
      setSignatureError("O arquivo da assinatura deve ter no máximo 2 MB.")
      return
    }

    const reader = new FileReader()
    reader.onloadend = () => {
      if (typeof reader.result === "string") {
        setSignatureUrl(reader.result)
        if (!signatureName.trim()) {
          setSignatureError(
            "Defina obrigatoriamente o nome que acompanhará sua assinatura."
          )
          setTimeout(() => signatureNameInputRef.current?.focus(), 50)
        } else {
          setSignatureError(null)
        }
      }
    }
    reader.readAsDataURL(file)
  }

  const handleSaveSignature = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!canEditCompanySignature || !currentTenant?.settings) return

    if (signatureUrl && !signatureName.trim()) {
      const msg =
        "O nome na assinatura digital é obrigatório quando há uma assinatura configurada."
      setSignatureError(msg)
      signatureNameInputRef.current?.focus()
      return
    }

    const s = currentTenant.settings
    try {
      await updateSettingsMutation.mutateAsync({
        companyName: s.companyName || currentTenant.name,
        legalName: s.legalName,
        documentNumber: s.documentNumber,
        phone: s.phone,
        whatsapp: s.whatsapp,
        email: s.email,
        address: s.address,
        logoUrl: s.logoUrl,
        primaryColor: s.primaryColor,
        defaultTerms: s.defaultTerms,
        elasticLockTolerancePercentage: s.elasticLockTolerancePercentage,
        requireMeasurementEvidence: s.requireMeasurementEvidence,
        signatureUrl: signatureUrl.trim() || null,
        signerName: signatureName.trim() || null,
        signerRole: signerRole.trim() || null,
      })

      await refreshCurrentWorkspaceDetails()
      setSignatureError(null)
      toast({
        title: "Assinatura oficial salva",
        description:
          "Sua assinatura foi salva e já aparece em orçamentos e aprovações.",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao salvar assinatura",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleRequestDisableMfaCode = async () => {
    try {
      const res = await requestMfaDisableCodeMutation.mutateAsync()
      setDisableCodeSent(true)
      toast({
        title: "Código enviado",
        description:
          res?.message || "Verifique seu e-mail para obter o código de confirmação.",
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao enviar código",
        description: getApiErrorMessage(error),
      })
    }
  }

  const handleToggleMfa = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mfaPassword) {
      toast({
        variant: "destructive",
        title: "Senha atual obrigatória",
        description: "Informe sua senha para alterar a configuração MFA.",
      })
      return
    }

    const currentlyEnabled = Boolean(authMe?.mfaEnabled)
    if (currentlyEnabled && !mfaCode.trim()) {
      toast({
        variant: "destructive",
        title: "Código obrigatório",
        description: "Solicite e informe o código enviado por e-mail para desativar o MFA.",
      })
      return
    }

    try {
      const res = await updateMfaMutation.mutateAsync({
        mfaEnabled: !currentlyEnabled,
        currentPassword: mfaPassword,
        verificationCode: currentlyEnabled ? mfaCode.trim() : null,
      })
      setMfaPassword("")
      setMfaCode("")
      setDisableCodeSent(false)
      toast({
        title: res.mfaEnabled ? "MFA ativado" : "MFA desativado",
        description: res.message,
      })
    } catch (error) {
      toast({
        variant: "destructive",
        title: "Erro ao atualizar MFA",
        description: getApiErrorMessage(error),
      })
    }
  }

  const displayName = authMe?.fullName || user?.name || "Usuário MediPro"
  const displayEmail = authMe?.email || user?.email || ""
  const displayPhone = authMe?.phone || user?.phone || ""
  const userInitials = displayName
    .split(" ")
    .map((n) => n[0])
    .slice(0, 2)
    .join("")
    .toUpperCase()

  const roleLabels: Record<string, string> = {
    MASTER: "Administrador Master",
    MANAGER: "Gestor / Dono (MANAGER)",
    PROJECT_SUPERVISOR: "Encarregado de Obra (SUPERVISOR)",
    MEMBER: "Instalador / Campo (MEMBER)",
    SOLO: "Profissional Autônomo (SOLO)",
  }

  return (
    <PageContainer className="space-y-6 pb-20">
      <div className="flex items-center gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          onClick={() => goBack("/")}
          className="text-xs text-slate-500 hover:text-slate-900 gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" />
          Voltar
        </Button>
      </div>

      <PageHeader
        title="Minha Conta"
        description="Dados da sua identidade autenticada, segurança MFA, assinatura e encerramento de sessão."
      />

      {isSolo && (
        <div className="border-b border-slate-200">
          <nav className="-mb-px flex space-x-6 overflow-x-auto">
            <Button
              type="button"
              variant="unstyled"
              size="auto"
              onClick={() => setActiveTab("account")}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 font-semibold text-xs transition-colors shrink-0 ${
                activeTab === "account"
                  ? "border-amber-500 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
              }`}
            >
              <UserIcon className="h-4 w-4 text-amber-500" />
              <span>Dados Pessoais &amp; Conta</span>
            </Button>

            <Button
              type="button"
              variant="unstyled"
              size="auto"
              onClick={() => setActiveTab("branding")}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 font-semibold text-xs transition-colors shrink-0 ${
                activeTab === "branding"
                  ? "border-amber-500 text-slate-900"
                  : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
              }`}
            >
              <Palette className="h-4 w-4 text-amber-500" />
              <span>Identidade Comercial (Papel Timbrado)</span>
            </Button>
          </nav>
        </div>
      )}

      {isSolo && activeTab === "branding" ? (
        <BrandIdentityFormTab />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Resumo da Conta */}
            <Card className="border-slate-200/90 shadow-2xs bg-white">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Perfil Autenticado</CardTitle>
                <CardDescription>
                  Identidade gerenciada pelo Identity API e vínculo no workspace ativo.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {isLoadingAuthMe ? (
                  <Skeleton className="h-24 w-full rounded-xl" />
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-slate-100 bg-slate-50/70">
                    <Avatar className="h-16 w-16 border-2 border-slate-200 text-lg font-bold bg-amber-500/10 text-amber-700">
                      <AvatarImage src={user?.avatarUrl} alt={displayName} />
                      <AvatarFallback>{userInitials}</AvatarFallback>
                    </Avatar>

                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {displayName}
                        </h3>
                        {authMe?.emailVerified && (
                          <Badge className="bg-emerald-50 text-emerald-700 border-emerald-200 text-[10px]">
                            E-mail verificado
                          </Badge>
                        )}
                      </div>
                      <p className="text-xs text-slate-600 flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5 text-slate-400" />
                        {displayEmail}
                      </p>
                      {displayPhone && (
                        <p className="text-xs text-slate-500 flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-slate-400" />
                          {formatPhoneDisplay(displayPhone)}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {canEditCompanySignature && (
                  <form
                    onSubmit={handleSaveSignature}
                    className="rounded-xl border border-amber-200/80 bg-amber-50/40 p-4 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-slate-900 flex items-center gap-1.5 uppercase tracking-wider">
                          <PenTool className="h-3.5 w-3.5 text-amber-600" />
                          <span>Assinatura Digital Oficial (PNG ou SVG)</span>
                        </h4>
                        <p className="text-[11px] text-slate-600 mt-0.5">
                          Obrigatória para enviar orçamentos, gerar link público e
                          carimbar aprovações.
                        </p>
                      </div>
                    </div>

                    {isLoadingTenant ? (
                      <Skeleton className="h-24 w-full rounded-xl" />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                        <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-slate-300 bg-white p-4 min-h-[104px] text-center">
                          {signatureUrl ? (
                            <div className="w-full space-y-1.5">
                              <img
                                src={signatureUrl}
                                alt="Preview da assinatura"
                                className="max-h-14 w-auto mx-auto object-contain"
                              />
                              <div className="w-4/5 mx-auto border-t border-slate-300 pt-1">
                                <span className="text-[11px] font-semibold text-slate-700 block truncate">
                                  {signatureName || "Nome obrigatório"}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-slate-400">
                              Envie sua assinatura (PNG/SVG)
                            </span>
                          )}
                        </div>

                        <div className="sm:col-span-7 space-y-3">
                          <Input
                            ref={signatureFileInputRef}
                            type="file"
                            accept=".png,.svg,image/png,image/svg+xml"
                            onChange={handleSignatureUpload}
                            className="hidden"
                          />

                          <div className="flex flex-wrap items-center gap-2">
                            <Button
                              type="button"
                              variant="outline"
                              size="sm"
                              disabled={updateSettingsMutation.isPending}
                              onClick={() =>
                                signatureFileInputRef.current?.click()
                              }
                              className="h-9 text-xs font-semibold gap-1.5 bg-white border-slate-300"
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
                                disabled={updateSettingsMutation.isPending}
                                onClick={() => setSignatureUrl("")}
                                className="h-9 text-xs text-rose-600 hover:bg-rose-50 gap-1"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                                <span>Remover</span>
                              </Button>
                            )}
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <Input
                              ref={signatureNameInputRef}
                              value={signatureName}
                              disabled={updateSettingsMutation.isPending}
                              onChange={(e) => {
                                setSignatureName(e.target.value)
                                if (signatureError && e.target.value.trim()) {
                                  setSignatureError(null)
                                }
                              }}
                              placeholder="Nome na assinatura *"
                              className="h-9 text-xs bg-white"
                            />
                            <Input
                              value={signerRole}
                              disabled={updateSettingsMutation.isPending}
                              onChange={(e) => setSignerRole(e.target.value)}
                              placeholder="Cargo / CREA (opcional)"
                              className="h-9 text-xs bg-white"
                            />
                          </div>

                          {signatureError && (
                            <p className="text-[11px] font-medium text-rose-600 flex items-center gap-1">
                              <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                              <span>{signatureError}</span>
                            </p>
                          )}

                          <div className="flex justify-end">
                            <Button
                              type="submit"
                              size="sm"
                              disabled={updateSettingsMutation.isPending}
                              className="gap-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold h-9 px-4"
                            >
                              <Save className="h-3.5 w-3.5 text-amber-400" />
                              <span>
                                {updateSettingsMutation.isPending
                                  ? "Salvando..."
                                  : "Salvar Assinatura"}
                              </span>
                            </Button>
                          </div>
                        </div>
                      </div>
                    )}
                  </form>
                )}
              </CardContent>
            </Card>

            {/* Autenticação em 2 Etapas (MFA) */}
            <Card className="border-slate-200/90 shadow-2xs bg-white">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <KeyRound className="h-4 w-4 text-amber-600" />
                      Autenticação Multifator (MFA)
                    </CardTitle>
                    <CardDescription className="text-xs">
                      Gerencie o recebimento do código de segurança em 2 etapas no seu e-mail.
                    </CardDescription>
                  </div>
                  {authMe && (
                    <Badge
                      variant="outline"
                      className={
                        authMe.mfaEnabled
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                          : "bg-slate-100 text-slate-600 border-slate-200"
                      }
                    >
                      {authMe.mfaEnabled ? "MFA Ativo" : "MFA Desativado"}
                    </Badge>
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleToggleMfa} className="space-y-3">
                  {authMe?.mfaEnabled && (
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs text-slate-600">
                        {disableCodeSent
                          ? "Código enviado para seu e-mail. Informe abaixo com sua senha atual."
                          : "Para desativar o MFA, solicite um código de confirmação por e-mail."}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={requestMfaDisableCodeMutation.isPending}
                        onClick={() => void handleRequestDisableMfaCode()}
                        className="text-xs h-8 shrink-0"
                      >
                        {requestMfaDisableCodeMutation.isPending
                          ? "Enviando..."
                          : "Enviar código"}
                      </Button>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <Input
                      type="password"
                      placeholder="Senha atual *"
                      value={mfaPassword}
                      disabled={updateMfaMutation.isPending}
                      onChange={(e) => setMfaPassword(e.target.value)}
                      className="h-9 text-xs"
                    />
                    {authMe?.mfaEnabled && (
                      <Input
                        placeholder="Código enviado por e-mail *"
                        value={mfaCode}
                        disabled={updateMfaMutation.isPending}
                        onChange={(e) => setMfaCode(e.target.value)}
                        className="h-9 text-xs font-mono"
                      />
                    )}
                  </div>

                  <div className="flex justify-end">
                    <Button
                      type="submit"
                      size="sm"
                      variant={authMe?.mfaEnabled ? "outline" : "default"}
                      disabled={updateMfaMutation.isPending}
                      className={
                        authMe?.mfaEnabled
                          ? "text-xs text-rose-700 border-rose-200 hover:bg-rose-50"
                          : "text-xs bg-slate-900 text-white hover:bg-slate-800"
                      }
                    >
                      {updateMfaMutation.isPending
                        ? "Atualizando..."
                        : authMe?.mfaEnabled
                          ? "Desativar MFA"
                          : "Ativar MFA"}
                    </Button>
                  </div>
                </form>
              </CardContent>
            </Card>

            {/* Encerrar Sessão */}
            <Card className="border-rose-200 bg-rose-50/20 shadow-2xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-rose-800 flex items-center gap-2">
                  <UserIcon className="h-4 w-4" />
                  Sessão no Dispositivo
                </CardTitle>
                <CardDescription>
                  Encerre sua sessão revogando os tokens de acesso neste navegador.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <p className="text-xs text-slate-600">
                    Você precisará autenticar novamente no próximo acesso.
                  </p>

                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => void handleLogout()}
                    className="gap-2 shrink-0 bg-rose-600 hover:bg-rose-700 text-white text-xs font-semibold h-9 px-4"
                  >
                    <LogOut className="h-4 w-4" />
                    Sair da conta
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Lateral Credencial */}
          <div className="space-y-6">
            <Card className="border-slate-200/90 shadow-2xs bg-white">
              <CardHeader className="pb-3 border-b border-slate-100">
                <CardTitle className="text-sm font-bold text-slate-800">
                  Credencial no Workspace
                </CardTitle>
                <CardDescription className="text-xs">
                  {user?.companyName || currentTenant?.name || "Ambiente MediPro"}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    E-mail de Login
                  </span>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-800">
                    <Mail className="h-3.5 w-3.5 text-amber-600 shrink-0" />
                    <span className="truncate">{displayEmail}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Perfil de Acesso (RBAC)
                  </span>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-800">
                    <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{roleLabels[user?.role || "MEMBER"] || user?.role}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Plano do Workspace
                  </span>
                  <div className="flex items-center gap-2 text-xs font-medium text-slate-800">
                    <CreditCard className="h-3.5 w-3.5 text-blue-600 shrink-0" />
                    <span>
                      {currentTenant?.entitlement?.planName ||
                        user?.plano ||
                        "Plano Ativo"}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-slate-400 uppercase tracking-wider block">
                    Status
                  </span>
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
                    <Calendar className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
                    <span>{authMe?.status === "active" || !authMe ? "Ativo e Verificado" : authMe.status}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      )}
    </PageContainer>
  )
}

export default ProfilePage
