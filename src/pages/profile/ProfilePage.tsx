import React, { useEffect, useRef, useState } from "react"
import { useNavigate, useSearchParams } from "react-router-dom"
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
  SunMoon,
  Trash2,
  Upload,
  User as UserIcon,
} from "lucide-react"
import { BrandIdentityFormTab } from "@/components/shared/BrandIdentityFormTab"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { StatusBadge } from "@/components/shared/StatusBadge"
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar"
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
import { getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { formatPhoneDisplay } from "@/utils/masks"
import { ThemeSelectorGrid } from "./components/ThemeSelectorGrid"

type ProfileTab = "account" | "appearance" | "branding"

export const ProfilePage: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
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

  const rawTab = searchParams.get("tab")
  const initialTab: ProfileTab =
    rawTab === "appearance"
      ? "appearance"
      : rawTab === "branding" && isSolo
        ? "branding"
        : "account"

  const [activeTab, setActiveTab] = useState<ProfileTab>(initialTab)

  const handleSelectTab = (tab: ProfileTab) => {
    setActiveTab(tab)
    setSearchParams(tab === "account" ? {} : { tab }, { replace: true })
  }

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
          res?.message ||
          "Verifique seu e-mail para obter o código de confirmação.",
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
        description:
          "Solicite e informe o código enviado por e-mail para desativar o MFA.",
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
          className="text-xs text-muted-foreground hover:text-foreground gap-1.5"
        >
          <ArrowLeft className="h-4 w-4" strokeWidth={1.75} />
          <span>Voltar</span>
        </Button>
      </div>

      <PageHeader
        title="Minha Conta"
        description="Gerencie sua identidade autenticada, segurança MFA, assinatura oficial e preferências visuais do MediPro."
      />

      {/* Navegação por Abas */}
      <div className="border-b border-border">
        <nav className="-mb-px flex space-x-5 md:space-x-6 overflow-x-auto flex-nowrap scrollbar-none">
          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => handleSelectTab("account")}
            className={`flex min-h-11 md:min-h-0 items-center gap-2 py-3 px-1 border-b-2 font-semibold text-xs transition-colors shrink-0 ${
              activeTab === "account"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
            }`}
          >
            <UserIcon
              className={`h-4 w-4 ${
                activeTab === "account"
                  ? "text-primary"
                  : "text-muted-foreground"
              }`}
              strokeWidth={1.75}
            />
            <span>Perfil &amp; Segurança</span>
          </Button>

          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => handleSelectTab("appearance")}
            className={`flex items-center gap-2 py-3 px-1 border-b-2 font-semibold text-xs transition-colors shrink-0 ${
              activeTab === "appearance"
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
            }`}
          >
            <SunMoon
              className={`h-4 w-4 ${
                activeTab === "appearance"
                  ? "text-primary"
                  : "text-muted-foreground"
              }`}
              strokeWidth={1.75}
            />
            <span>Aparência &amp; Temas</span>
          </Button>

          {isSolo && (
            <Button
              type="button"
              variant="unstyled"
              size="auto"
              onClick={() => handleSelectTab("branding")}
              className={`flex items-center gap-2 py-3 px-1 border-b-2 font-semibold text-xs transition-colors shrink-0 ${
                activeTab === "branding"
                  ? "border-primary text-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
              }`}
            >
              <Palette
                className={`h-4 w-4 ${
                  activeTab === "branding"
                    ? "text-primary"
                    : "text-muted-foreground"
                }`}
                strokeWidth={1.75}
              />
              <span>Identidade Comercial (Papel Timbrado)</span>
            </Button>
          )}
        </nav>
      </div>

      {activeTab === "appearance" ? (
        <ThemeSelectorGrid />
      ) : isSolo && activeTab === "branding" ? (
        <BrandIdentityFormTab />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            {/* Resumo da Conta */}
            <Card className="border-border shadow-card bg-card">
              <CardHeader className="pb-4">
                <CardTitle className="text-lg">Perfil Autenticado</CardTitle>
                <CardDescription>
                  Identidade gerenciada pelo Identity API e vínculo no workspace
                  ativo.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                {isLoadingAuthMe ? (
                  <Skeleton className="h-24 w-full rounded-xl" />
                ) : (
                  <div className="flex flex-col sm:flex-row sm:items-center gap-4 p-4 rounded-xl border border-border bg-muted/40">
                    <Avatar className="h-16 w-16 border-2 border-border text-lg font-bold bg-primary/10 text-primary">
                      <AvatarImage src={user?.avatarUrl} alt={displayName} />
                      <AvatarFallback>{userInitials}</AvatarFallback>
                    </Avatar>

                    <div className="space-y-1 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-base font-bold text-foreground">
                          {displayName}
                        </h3>
                        {authMe?.emailVerified && (
                          <StatusBadge
                            status="approved"
                            label="E-mail verificado"
                            size="sm"
                          />
                        )}
                      </div>
                      <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                        <Mail className="h-3.5 w-3.5" strokeWidth={1.75} />
                        {displayEmail}
                      </p>
                      {displayPhone && (
                        <p className="text-xs text-muted-foreground flex items-center gap-1.5 tabular-nums">
                          <Phone className="h-3.5 w-3.5" strokeWidth={1.75} />
                          {formatPhoneDisplay(displayPhone)}
                        </p>
                      )}
                    </div>
                  </div>
                )}

                {canEditCompanySignature && (
                  <form
                    onSubmit={handleSaveSignature}
                    className="rounded-xl border border-primary/25 bg-primary/5 p-4 space-y-4"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h4 className="text-xs font-bold text-foreground flex items-center gap-1.5 uppercase tracking-wider">
                          <PenTool
                            className="h-3.5 w-3.5 text-primary"
                            strokeWidth={1.75}
                          />
                          <span>Assinatura Digital Oficial (PNG ou SVG)</span>
                        </h4>
                        <p className="text-[11px] text-muted-foreground mt-0.5">
                          Obrigatória para enviar orçamentos, gerar link público
                          e carimbar aprovações.
                        </p>
                      </div>
                    </div>

                    {isLoadingTenant ? (
                      <Skeleton className="h-24 w-full rounded-xl" />
                    ) : (
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                        <div className="sm:col-span-5 flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card p-4 min-h-[104px] text-center">
                          {signatureUrl ? (
                            <div className="w-full space-y-1.5">
                              <img
                                src={signatureUrl}
                                alt="Preview da assinatura"
                                className="max-h-14 w-auto mx-auto object-contain rounded bg-white p-1"
                              />
                              <div className="w-4/5 mx-auto border-t border-border pt-1">
                                <span className="text-[11px] font-semibold text-foreground block truncate">
                                  {signatureName || "Nome obrigatório"}
                                </span>
                              </div>
                            </div>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">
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
                              className="h-9 text-xs font-semibold gap-1.5"
                            >
                              <Upload
                                className="h-3.5 w-3.5 text-primary"
                                strokeWidth={1.75}
                              />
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
                                className="h-9 text-xs text-rose-600 dark:text-rose-400 hover:bg-rose-500/10 gap-1"
                              >
                                <Trash2
                                  className="h-3.5 w-3.5"
                                  strokeWidth={1.75}
                                />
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
                              className="h-9 text-xs"
                            />
                            <Input
                              value={signerRole}
                              disabled={updateSettingsMutation.isPending}
                              onChange={(e) => setSignerRole(e.target.value)}
                              placeholder="Cargo / CREA (opcional)"
                              className="h-9 text-xs"
                            />
                          </div>

                          {signatureError && (
                            <p className="text-[11px] font-medium text-rose-600 dark:text-rose-400 flex items-center gap-1">
                              <AlertCircle
                                className="h-3.5 w-3.5 shrink-0"
                                strokeWidth={1.75}
                              />
                              <span>{signatureError}</span>
                            </p>
                          )}

                          <div className="flex justify-end">
                            <Button
                              type="submit"
                              size="sm"
                              disabled={updateSettingsMutation.isPending}
                              className="gap-2 text-xs h-9 px-4"
                            >
                              <Save className="h-3.5 w-3.5" strokeWidth={1.75} />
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
            <Card className="border-border shadow-card bg-card">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <CardTitle className="text-base flex items-center gap-2">
                      <KeyRound
                        className="h-4 w-4 text-primary"
                        strokeWidth={1.75}
                      />
                      <span>Autenticação Multifator (MFA)</span>
                    </CardTitle>
                    <CardDescription className="text-xs mt-0.5">
                      Gerencie o recebimento do código de segurança em 2 etapas no
                      seu e-mail.
                    </CardDescription>
                  </div>
                  {authMe && (
                    <StatusBadge
                      status={authMe.mfaEnabled ? "active" : "inactive"}
                      label={authMe.mfaEnabled ? "MFA Ativo" : "MFA Desativado"}
                      size="sm"
                    />
                  )}
                </div>
              </CardHeader>
              <CardContent>
                <form onSubmit={handleToggleMfa} className="space-y-3">
                  {authMe?.mfaEnabled && (
                    <div className="rounded-lg border border-border bg-muted/50 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">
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

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    <Input
                      type="password"
                      autoComplete="current-password"
                      placeholder="Senha atual *"
                      value={mfaPassword}
                      disabled={updateMfaMutation.isPending}
                      onChange={(e) => setMfaPassword(e.target.value)}
                      className="md:h-9 md:text-xs"
                    />
                    {authMe?.mfaEnabled && (
                      <Input
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        placeholder="Código enviado por e-mail *"
                        value={mfaCode}
                        disabled={updateMfaMutation.isPending}
                        onChange={(e) => setMfaCode(e.target.value)}
                        className="md:h-9 md:text-xs font-mono"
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
                          ? "w-full sm:w-auto min-h-11 md:min-h-0 text-xs text-rose-700 dark:text-rose-300 border-rose-500/30 hover:bg-rose-500/10"
                          : "w-full sm:w-auto min-h-11 md:min-h-0 text-xs"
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
            <Card className="border-rose-500/30 bg-rose-500/5 shadow-2xs">
              <CardHeader className="pb-3">
                <CardTitle className="text-base text-rose-700 dark:text-rose-300 flex items-center gap-2">
                  <UserIcon className="h-4 w-4" strokeWidth={1.75} />
                  <span>Sessão no Dispositivo</span>
                </CardTitle>
                <CardDescription>
                  Encerre sua sessão revogando os tokens de acesso neste
                  navegador.
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-2">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                  <p className="text-xs text-muted-foreground">
                    Você precisará autenticar novamente no próximo acesso.
                  </p>

                  <Button
                    type="button"
                    variant="destructive"
                    onClick={() => void handleLogout()}
                    className="gap-2 shrink-0 text-xs h-9 px-4"
                  >
                    <LogOut className="h-4 w-4" strokeWidth={1.75} />
                    <span>Sair da conta</span>
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Lateral Credencial */}
          <div className="space-y-6">
            <Card className="border-border shadow-card bg-card">
              <CardHeader className="pb-3 border-b border-border/70">
                <CardTitle className="text-sm font-bold text-foreground">
                  Credencial no Workspace
                </CardTitle>
                <CardDescription className="text-xs">
                  {user?.companyName ||
                    currentTenant?.name ||
                    "Ambiente MediPro"}
                </CardDescription>
              </CardHeader>
              <CardContent className="pt-4 space-y-4">
                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                    E-mail de Login
                  </span>
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <Mail
                      className="h-3.5 w-3.5 text-primary shrink-0"
                      strokeWidth={1.75}
                    />
                    <span className="truncate">{displayEmail}</span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                    Perfil de Acesso (RBAC)
                  </span>
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <ShieldCheck
                      className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                      strokeWidth={1.75}
                    />
                    <span>
                      {roleLabels[user?.role || "MEMBER"] || user?.role}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                    Plano do Workspace
                  </span>
                  <div className="flex items-center gap-2 text-xs font-medium text-foreground">
                    <CreditCard
                      className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0"
                      strokeWidth={1.75}
                    />
                    <span>
                      {currentTenant?.entitlement?.planName ||
                        user?.plano ||
                        "Plano Ativo"}
                    </span>
                  </div>
                </div>

                <div className="space-y-1">
                  <span className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wider block">
                    Status
                  </span>
                  <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <Calendar
                      className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                      strokeWidth={1.75}
                    />
                    <span>
                      {authMe?.status === "active" || !authMe
                        ? "Ativo e Verificado"
                        : authMe.status}
                    </span>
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
