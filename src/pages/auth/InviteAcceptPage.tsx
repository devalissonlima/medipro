import * as React from "react"
import { useNavigate, useParams } from "react-router-dom"
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
  Zap,
} from "lucide-react"
import { BrandLogo } from "@/components/shared/BrandLogo"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Skeleton } from "@/components/ui/skeleton"
import { useToast } from "@/components/ui/use-toast"
import {
  useLoginMutation,
  useRegisterMutation,
  useResendMfaMutation,
  useVerifyMfaMutation,
} from "@/hooks/api/useAuth"
import {
  useAcceptInvitation,
  usePublicInvitation,
} from "@/hooks/api/useTenancy"
import { useMediaQuery } from "@/hooks/useMediaQuery"
import { ApiError, getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { useNavigationHistoryStore } from "@/stores/navigationHistoryStore"
import { InviteShowcaseCanvas } from "./components/InviteShowcaseCanvas"
import { InviteWorkspaceCard } from "./components/InviteWorkspaceCard"

type InviteFlowMode = "register" | "login"

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

interface PasswordVisibilityButtonProps {
  visible: boolean
  onToggle: () => void
  disabled?: boolean
}

function PasswordVisibilityButton({
  visible,
  onToggle,
  disabled,
}: PasswordVisibilityButtonProps) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="icon"
      disabled={disabled}
      onClick={onToggle}
      aria-label={visible ? "Ocultar senha" : "Mostrar senha"}
      aria-pressed={visible}
      className="absolute right-1 top-1/2 -translate-y-1/2 min-h-11 min-w-11 h-11 w-11 md:min-h-9 md:min-w-9 md:h-9 md:w-9 text-muted-foreground hover:text-foreground"
      tabIndex={-1}
    >
      {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
    </Button>
  )
}

function StickyMobileAction({ children }: { children: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-20 md:static bg-card/95 backdrop-blur-md md:bg-transparent pt-3 pb-[calc(1rem+env(safe-area-inset-bottom))] md:pt-1 md:pb-0 -mx-5 px-5 sm:-mx-8 sm:px-8 md:mx-0 md:px-0 border-t border-border/50 md:border-0">
      {children}
    </div>
  )
}

export function InviteAcceptPage() {
  const { token = "" } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const { toast } = useToast()
  const isDesktopOrTablet = useMediaQuery("(min-width: 768px)")

  const {
    isAuthenticated,
    authProfile,
    completeAuthentication,
    refreshWorkspaces,
    selectWorkspace,
  } = useAuthStore()

  const {
    data: invitation,
    isLoading: isLoadingInvitation,
    error: invitationError,
  } = usePublicInvitation(token)

  const registerMutation = useRegisterMutation()
  const loginMutation = useLoginMutation()
  const verifyMfaMutation = useVerifyMfaMutation()
  const resendMfaMutation = useResendMfaMutation()
  const acceptMutation = useAcceptInvitation()

  const [mode, setMode] = React.useState<InviteFlowMode>("register")
  const [fullName, setFullName] = React.useState("")
  const [password, setPassword] = React.useState("")
  const [confirmPassword, setConfirmPassword] = React.useState("")
  const [showPassword, setShowPassword] = React.useState(false)

  const [mfaChallengeToken, setMfaChallengeToken] = React.useState<string | null>(null)
  const [mfaCode, setMfaCode] = React.useState("")
  const [mfaExpiresIn, setMfaExpiresIn] = React.useState(0)
  const [resendCooldown, setResendCooldown] = React.useState(0)

  const [errorMessage, setErrorMessage] = React.useState<string | null>(null)
  const [infoMessage, setInfoMessage] = React.useState<string | null>(null)
  const [isFinalizing, setIsFinalizing] = React.useState(false)

  React.useEffect(() => {
    if (invitation?.invitedName && !fullName) {
      setFullName(invitation.invitedName)
    }
  }, [invitation?.invitedName, fullName])

  React.useEffect(() => {
    if (!mfaChallengeToken) return
    const timer = window.setInterval(() => {
      setMfaExpiresIn((prev) => (prev > 0 ? prev - 1 : 0))
      setResendCooldown((prev) => (prev > 0 ? prev - 1 : 0))
    }, 1000)
    return () => window.clearInterval(timer)
  }, [mfaChallengeToken])

  const isBusy =
    registerMutation.isPending ||
    loginMutation.isPending ||
    verifyMfaMutation.isPending ||
    acceptMutation.isPending ||
    isFinalizing

  const isCurrentUserMatchingInvite = Boolean(
    isAuthenticated &&
      authProfile?.email &&
      invitation?.invitedEmail &&
      authProfile.email.trim().toLowerCase() ===
        invitation.invitedEmail.trim().toLowerCase()
  )

  const redirectAfterAccept = (role: string, companyName: string) => {
    toast({
      title: "Convite aceito com sucesso!",
      description: `Você agora faz parte da equipe ${companyName}.`,
    })
    useNavigationHistoryStore.getState().clearOnLogin()
    const target = role === "MANAGER" || role === "SOLO" ? "/dashboard" : "/"
    navigate(target, { replace: true })
  }

  const finalizeWithTokens = async (tokens: {
    accessToken: string
    refreshToken: string
  }) => {
    setIsFinalizing(true)
    try {
      const accepted = await acceptMutation.mutateAsync({
        token,
        accessToken: tokens.accessToken,
      })
      const selectedWorkspace = await completeAuthentication(tokens)
      if (selectedWorkspace?.tenantId !== accepted.tenantId) {
        await selectWorkspace(accepted.tenantId)
      }
      redirectAfterAccept(accepted.role, accepted.companyName)
    } finally {
      setIsFinalizing(false)
    }
  }

  const handleAcceptWithCurrentSession = async () => {
    if (!invitation) return
    setErrorMessage(null)
    setIsFinalizing(true)
    try {
      const accepted = await acceptMutation.mutateAsync({ token })
      await refreshWorkspaces()
      await selectWorkspace(accepted.tenantId)
      redirectAfterAccept(accepted.role, accepted.companyName)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error))
    } finally {
      setIsFinalizing(false)
    }
  }

  const handleAuthenticateAndAccept = async (email: string, pwd: string) => {
    const loginRes = await loginMutation.mutateAsync({ email, password: pwd })

    if (!loginRes.requiresMfa && loginRes.accessToken && loginRes.refreshToken) {
      await finalizeWithTokens({
        accessToken: loginRes.accessToken,
        refreshToken: loginRes.refreshToken,
      })
      return
    }

    if (loginRes.requiresMfa && loginRes.mfaChallengeToken) {
      setMfaChallengeToken(loginRes.mfaChallengeToken)
      setMfaExpiresIn(loginRes.expiresInSeconds || 300)
      setResendCooldown(60)
      setMfaCode("")
      setInfoMessage(
        "Enviamos um código de verificação para o seu e-mail. Digite-o abaixo para concluir o aceite."
      )
      return
    }

    setErrorMessage("Resposta inesperada do servidor de autenticação.")
  }

  const handleRegisterSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!invitation) return
    setErrorMessage(null)
    setInfoMessage(null)

    const cleanName = fullName.trim()
    if (cleanName.length < 2) {
      setErrorMessage("Informe seu nome completo (mínimo de 2 caracteres).")
      return
    }
    if (password.length < 8) {
      setErrorMessage("A senha deve conter no mínimo 8 caracteres.")
      return
    }
    if (password !== confirmPassword) {
      setErrorMessage("A confirmação de senha não confere.")
      return
    }

    try {
      await registerMutation.mutateAsync({
        email: invitation.invitedEmail,
        fullName: cleanName,
        password,
      })
      await handleAuthenticateAndAccept(invitation.invitedEmail, password)
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setErrorMessage(
          "Este e-mail já possui uma conta cadastrada. Alterne para a aba 'Já tenho conta' para entrar."
        )
        return
      }
      setErrorMessage(getApiErrorMessage(error))
    }
  }

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!invitation) return
    setErrorMessage(null)
    setInfoMessage(null)

    if (!password) {
      setErrorMessage("Informe sua senha de acesso.")
      return
    }

    try {
      await handleAuthenticateAndAccept(invitation.invitedEmail, password)
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error))
    }
  }

  const handleMfaSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!mfaChallengeToken) return
    setErrorMessage(null)

    const cleanCode = mfaCode.trim()
    if (!cleanCode) {
      setErrorMessage("Informe o código de verificação recebido por e-mail.")
      return
    }

    try {
      const tokens = await verifyMfaMutation.mutateAsync({
        mfaChallengeToken,
        code: cleanCode,
      })
      await finalizeWithTokens({
        accessToken: tokens.accessToken,
        refreshToken: tokens.refreshToken,
      })
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error))
    }
  }

  const handleResendMfa = async () => {
    if (!mfaChallengeToken || resendCooldown > 0) return
    setErrorMessage(null)
    try {
      const res = await resendMfaMutation.mutateAsync({ mfaChallengeToken })
      if (res.mfaChallengeToken) {
        setMfaChallengeToken(res.mfaChallengeToken)
        setMfaExpiresIn(res.expiresInSeconds || 300)
      }
      setResendCooldown(60)
      setInfoMessage("Um novo código de verificação foi enviado para o seu e-mail.")
    } catch (error) {
      setErrorMessage(getApiErrorMessage(error))
    }
  }

  const switchMode = (nextMode: InviteFlowMode) => {
    setMode(nextMode)
    setErrorMessage(null)
    setInfoMessage(null)
    setPassword("")
    setConfirmPassword("")
    setMfaChallengeToken(null)
    setMfaCode("")
  }

  return (
    <div className="min-h-[100dvh] w-full flex bg-card text-foreground overflow-x-clip">
      {/* Coluna Esquerda — App Onboarding (Mobile) / Painel de Convite (Tablet & Desktop) */}
      <main className="w-full md:w-[460px] lg:w-[500px] shrink-0 flex flex-col justify-between bg-card md:border-r md:border-border/60 md:shadow-[12px_0_40px_-16px_rgba(15,23,42,0.14)] dark:md:shadow-[12px_0_40px_-16px_rgba(0,0,0,0.5)] relative z-10">
        {/* Header compacto com safe-area */}
        <header className="px-5 sm:px-8 md:px-10 pt-[calc(1.25rem+env(safe-area-inset-top))] pb-3 md:pt-9 md:pb-4 flex items-center justify-between gap-3">
          <BrandLogo size="md" tone="adaptive" />
          <Badge
            variant="outline"
            className="md:hidden text-[11px] font-medium bg-muted/60 text-muted-foreground border-border/70"
          >
            Convite de Equipe
          </Badge>
        </header>

        {/* Área central do fluxo */}
        <div className="flex-1 flex flex-col justify-center w-full max-w-[420px] mx-auto px-5 sm:px-8 md:px-10 py-3 md:py-5">
          {isLoadingInvitation ? (
            <div
              aria-busy="true"
              aria-label="Validando link de convite"
              className="space-y-5"
            >
              <div className="space-y-2">
                <Skeleton className="h-7 w-52" />
                <Skeleton className="h-4 w-72 max-w-full" />
              </div>
              <Skeleton className="h-28 w-full rounded-2xl" />
              <div className="space-y-3">
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
                <Skeleton className="h-12 w-full rounded-lg" />
              </div>
            </div>
          ) : invitationError || !invitation ? (
            <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6 text-center space-y-5">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-rose-500/10 text-rose-600 dark:text-rose-400 border border-rose-500/25">
                <AlertCircle className="h-7 w-7" strokeWidth={1.75} />
              </div>

              <div className="space-y-2">
                <h1 className="font-display text-xl font-bold text-foreground">
                  Convite indisponível
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {invitationError
                    ? getApiErrorMessage(invitationError)
                    : "Não foi possível validar o link de convite."}
                </p>
                <p className="text-xs text-muted-foreground/80">
                  Peça ao gestor do workspace que envie um novo convite ou acesse com sua conta existente.
                </p>
              </div>

              <Button
                type="button"
                onClick={() => navigate("/login")}
                className="w-full min-h-12 h-12 font-semibold text-base md:text-sm gap-2"
              >
                <span>Ir para o Login</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Cabeçalho Contextual */}
              <div className="space-y-1">
                <h1 className="font-display text-xl sm:text-2xl font-bold tracking-tight text-foreground">
                  {mfaChallengeToken
                    ? "Verificação em 2 Etapas"
                    : "Você foi convidado para colaborar"}
                </h1>
                <p className="text-sm text-muted-foreground leading-relaxed">
                  {mfaChallengeToken
                    ? `Digite o código de verificação enviado para ${invitation.invitedEmail}.`
                    : "Confirme suas credenciais abaixo para ingressar no workspace."}
                </p>
              </div>

              {/* Cartão de Credencial do Workspace */}
              <InviteWorkspaceCard invitation={invitation} />

              {/* Banners de feedback */}
              {infoMessage && (
                <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-700 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className="flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-700 dark:text-rose-300">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {isCurrentUserMatchingInvite && !mfaChallengeToken ? (
                <div className="space-y-5">
                  <div className="flex items-start gap-3 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-xs text-emerald-800 dark:text-emerald-200 leading-relaxed">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-semibold text-foreground">
                        Sessão ativa identificada
                      </p>
                      <p>
                        Você já está conectado como{" "}
                        <strong className="text-foreground">
                          {authProfile?.email}
                        </strong>
                        . Confirme em 1 clique para ingressar na equipe{" "}
                        <strong className="text-foreground">
                          {invitation.companyName}
                        </strong>
                        .
                      </p>
                    </div>
                  </div>

                  <StickyMobileAction>
                    <Button
                      type="button"
                      disabled={isBusy}
                      onClick={handleAcceptWithCurrentSession}
                      className="w-full min-h-12 h-12 font-semibold text-base md:text-sm gap-2 shadow-sm"
                    >
                      {isBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Preparando seu workspace...</span>
                        </>
                      ) : (
                        <>
                          <span>Aceitar convite e acessar workspace</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </StickyMobileAction>
                </div>
              ) : mfaChallengeToken ? (
                <form onSubmit={handleMfaSubmit} className="space-y-4">
                  <div className="flex items-center justify-between rounded-xl border border-border bg-muted/50 px-3.5 py-2.5 text-xs text-muted-foreground">
                    <span>Validade do código</span>
                    <span
                      className={`font-mono font-bold tabular-nums ${
                        mfaExpiresIn > 30
                          ? "text-foreground"
                          : "text-rose-600 dark:text-rose-400"
                      }`}
                    >
                      {formatCountdown(mfaExpiresIn)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-mfa-code"
                      className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-primary" />
                      <span>Código de verificação</span>
                    </label>
                    <Input
                      id="invite-mfa-code"
                      type="text"
                      inputMode="numeric"
                      maxLength={12}
                      placeholder="000000"
                      value={mfaCode}
                      onChange={(e) => setMfaCode(e.target.value)}
                      disabled={isBusy}
                      className="min-h-12 h-12 text-center font-mono text-base md:text-lg tracking-widest"
                      autoComplete="one-time-code"
                    />
                  </div>

                  <div className="flex items-center justify-between gap-2">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => {
                        setMfaChallengeToken(null)
                        setMfaCode("")
                      }}
                      className="min-h-11 md:min-h-9 px-3 text-xs text-muted-foreground hover:text-foreground gap-1.5"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      <span>Voltar</span>
                    </Button>

                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleResendMfa}
                      disabled={
                        resendCooldown > 0 ||
                        resendMfaMutation.isPending ||
                        isBusy
                      }
                      className="min-h-11 md:min-h-9 px-3 text-xs gap-1.5"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          resendMfaMutation.isPending ? "animate-spin" : ""
                        }`}
                      />
                      <span>
                        {resendCooldown > 0
                          ? `Reenviar (${resendCooldown}s)`
                          : "Reenviar código"}
                      </span>
                    </Button>
                  </div>

                  <StickyMobileAction>
                    <Button
                      type="submit"
                      disabled={isBusy || mfaExpiresIn <= 0}
                      className="w-full min-h-12 h-12 font-semibold text-base md:text-sm gap-2 shadow-sm"
                    >
                      {isBusy ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          <span>Validando e preparando workspace...</span>
                        </>
                      ) : (
                        <>
                          <span>Verificar e aceitar convite</span>
                          <ArrowRight className="h-4 w-4" />
                        </>
                      )}
                    </Button>
                  </StickyMobileAction>
                </form>
              ) : (
                <div className="space-y-4">
                  {isAuthenticated && authProfile?.email && (
                    <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-800 dark:text-amber-200 leading-relaxed">
                      <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400 mt-0.5" />
                      <span>
                        Você está autenticado como{" "}
                        <strong className="text-foreground">
                          {authProfile.email}
                        </strong>
                        , mas este convite é exclusivo para{" "}
                        <strong className="text-foreground">
                          {invitation.invitedEmail}
                        </strong>
                        . Entre com a conta convidada abaixo.
                      </span>
                    </div>
                  )}

                  {/* Seletor Nativo de Fluxo */}
                  <div
                    role="tablist"
                    aria-label="Modo de acesso ao convite"
                    className="grid grid-cols-2 gap-1 rounded-xl bg-muted p-1 border border-border/50"
                  >
                    <Button
                      type="button"
                      role="tab"
                      aria-selected={mode === "register"}
                      variant="unstyled"
                      size="auto"
                      onClick={() => switchMode("register")}
                      className={`min-h-11 rounded-lg py-2 px-3 text-xs sm:text-sm font-semibold transition-all ${
                        mode === "register"
                          ? "bg-card text-foreground shadow-xs ring-1 ring-border/70"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Primeiro acesso
                    </Button>
                    <Button
                      type="button"
                      role="tab"
                      aria-selected={mode === "login"}
                      variant="unstyled"
                      size="auto"
                      onClick={() => switchMode("login")}
                      className={`min-h-11 rounded-lg py-2 px-3 text-xs sm:text-sm font-semibold transition-all ${
                        mode === "login"
                          ? "bg-card text-foreground shadow-xs ring-1 ring-border/70"
                          : "text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      Já tenho conta
                    </Button>
                  </div>

                  {/* E-mail bloqueado do convite */}
                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-email-readonly"
                      className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                    >
                      <Mail className="h-3.5 w-3.5 text-muted-foreground" />
                      <span>E-mail vinculado ao convite</span>
                    </label>
                    <Input
                      id="invite-email-readonly"
                      type="email"
                      value={invitation.invitedEmail}
                      disabled
                      readOnly
                      autoComplete="email"
                      className="min-h-12 h-12 text-base md:text-sm bg-muted/60 text-muted-foreground font-medium border-border/70 cursor-not-allowed"
                    />
                  </div>

                  {mode === "register" ? (
                    <form onSubmit={handleRegisterSubmit} className="space-y-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="invite-full-name"
                          className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                        >
                          <User className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Nome completo</span>
                        </label>
                        <Input
                          id="invite-full-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          disabled={isBusy}
                          placeholder="Seu nome completo"
                          autoComplete="name"
                          className="min-h-12 h-12 text-base md:text-sm"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="invite-password"
                          className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Crie sua senha (mínimo 8 caracteres)</span>
                        </label>
                        <div className="relative">
                          <Input
                            id="invite-password"
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isBusy}
                            placeholder="••••••••"
                            className="min-h-12 h-12 text-base md:text-sm pr-12"
                            autoComplete="new-password"
                          />
                          <PasswordVisibilityButton
                            visible={showPassword}
                            disabled={isBusy}
                            onToggle={() => setShowPassword((prev) => !prev)}
                          />
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="invite-confirm-password"
                          className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                        >
                          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Confirmar senha</span>
                        </label>
                        <Input
                          id="invite-confirm-password"
                          type={showPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          disabled={isBusy}
                          placeholder="••••••••"
                          autoComplete="new-password"
                          className="min-h-12 h-12 text-base md:text-sm"
                        />
                      </div>

                      <StickyMobileAction>
                        <Button
                          type="submit"
                          disabled={isBusy}
                          className="w-full min-h-12 h-12 font-semibold text-base md:text-sm gap-2 shadow-sm"
                        >
                          {isBusy ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Preparando seu workspace...</span>
                            </>
                          ) : (
                            <>
                              <span>Criar conta e aceitar convite</span>
                              <ArrowRight className="h-4 w-4" />
                            </>
                          )}
                        </Button>
                      </StickyMobileAction>
                    </form>
                  ) : (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="invite-login-password"
                          className="text-xs font-semibold text-foreground flex items-center gap-1.5"
                        >
                          <Lock className="h-3.5 w-3.5 text-muted-foreground" />
                          <span>Senha da sua conta</span>
                        </label>
                        <div className="relative">
                          <Input
                            id="invite-login-password"
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isBusy}
                            placeholder="••••••••"
                            className="min-h-12 h-12 text-base md:text-sm pr-12"
                            autoComplete="current-password"
                          />
                          <PasswordVisibilityButton
                            visible={showPassword}
                            disabled={isBusy}
                            onToggle={() => setShowPassword((prev) => !prev)}
                          />
                        </div>
                      </div>

                      <StickyMobileAction>
                        <Button
                          type="submit"
                          disabled={isBusy}
                          className="w-full min-h-12 h-12 font-semibold text-base md:text-sm gap-2 shadow-sm"
                        >
                          {isBusy ? (
                            <>
                              <Loader2 className="h-4 w-4 animate-spin" />
                              <span>Entrando no workspace...</span>
                            </>
                          ) : (
                            <>
                              <span>Entrar e aceitar convite</span>
                              <ArrowRight className="h-4 w-4" />
                            </>
                          )}
                        </Button>
                      </StickyMobileAction>
                    </form>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Rodapé institucional em Tablet & Desktop */}
        <footer className="hidden md:block px-10 pb-8 pt-4 border-t border-border/50 space-y-2.5">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Medições Precisas</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Zap className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Aprovação Ágil</span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-primary shrink-0" />
              <span>Dados Seguros</span>
            </span>
          </div>

          <p className="text-[11px] text-muted-foreground/80">
            MediPro SaaS &copy; {new Date().getFullYear()} — Acesso seguro ao workspace da sua equipe
          </p>
        </footer>
      </main>

      {/* Coluna Direita — Palco Vetorial Colaborativo (montado apenas >= 768px) */}
      {isDesktopOrTablet && (
        <InviteShowcaseCanvas
          companyName={invitation?.companyName}
          roleLabel={invitation?.roleLabel}
        />
      )}
    </div>
  )
}
