import * as React from "react"
import { useNavigate, useParams } from "react-router-dom"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  CheckCircle2,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
  User,
} from "lucide-react"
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
  useLoginMutation,
  useRegisterMutation,
  useResendMfaMutation,
  useVerifyMfaMutation,
} from "@/hooks/api/useAuth"
import {
  useAcceptInvitation,
  usePublicInvitation,
} from "@/hooks/api/useTenancy"
import { ApiError, getApiErrorMessage } from "@/lib/fetchApi"
import { useAuthStore } from "@/stores/authStore"
import { useNavigationHistoryStore } from "@/stores/navigationHistoryStore"

type InviteFlowMode = "register" | "login"

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export function InviteAcceptPage() {
  const { token = "" } = useParams<{ token: string }>()
  const navigate = useNavigate()
  const { toast } = useToast()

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
    <div className="min-h-screen w-full bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6">
      <div className="w-full max-w-lg space-y-4">
        <div className="flex items-center justify-center gap-2.5 text-slate-900">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500 text-slate-950 shadow-sm">
            <HardHat className="h-5 w-5" />
          </div>
          <span className="text-xl font-extrabold tracking-tight">MediPro</span>
        </div>

        {isLoadingInvitation ? (
          <Card className="border-slate-200 bg-white shadow-xl shadow-slate-200/50">
            <CardHeader className="space-y-2">
              <Skeleton className="h-6 w-48 mx-auto" />
              <Skeleton className="h-4 w-64 mx-auto" />
            </CardHeader>
            <CardContent className="space-y-4">
              <Skeleton className="h-20 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-lg" />
              <Skeleton className="h-10 w-full rounded-lg" />
            </CardContent>
          </Card>
        ) : invitationError || !invitation ? (
          <Card className="border-rose-200 bg-white shadow-xl shadow-slate-200/50">
            <CardHeader className="text-center space-y-2">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-rose-50 text-rose-600 border border-rose-200">
                <AlertCircle className="h-6 w-6" />
              </div>
              <CardTitle className="text-xl font-bold text-slate-900">
                Convite indisponível
              </CardTitle>
              <CardDescription className="text-sm text-slate-600">
                {invitationError
                  ? getApiErrorMessage(invitationError)
                  : "Não foi possível validar o link de convite."}
              </CardDescription>
            </CardHeader>
            <CardContent className="flex justify-center pt-1 pb-6">
              <Button
                type="button"
                onClick={() => navigate("/login")}
                className="bg-slate-900 hover:bg-slate-800 text-white gap-2"
              >
                <span>Ir para o Login</span>
                <ArrowRight className="h-4 w-4" />
              </Button>
            </CardContent>
          </Card>
        ) : (
          <Card className="border-slate-200 bg-white shadow-xl shadow-slate-200/50">
            <CardHeader className="space-y-3 pb-4 border-b border-slate-100">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <Badge
                  variant="outline"
                  className="bg-amber-50 text-amber-800 border-amber-200 gap-1.5 font-semibold"
                >
                  <Building2 className="h-3.5 w-3.5" />
                  {invitation.companyName}
                </Badge>
                <Badge
                  variant="outline"
                  className="bg-blue-50 text-blue-700 border-blue-200 font-semibold"
                >
                  {invitation.roleLabel}
                </Badge>
              </div>
              <div>
                <CardTitle className="text-xl font-bold text-slate-900">
                  {mfaChallengeToken
                    ? "Verificação em 2 Etapas"
                    : "Convite para Equipe"}
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm text-slate-500 mt-1">
                  {mfaChallengeToken
                    ? `Digite o código enviado para ${invitation.invitedEmail}.`
                    : `Você foi convidado(a) para integrar o workspace de ${invitation.companyName}.`}
                </CardDescription>
              </div>
            </CardHeader>

            <CardContent className="pt-5 space-y-4">
              {infoMessage && (
                <div className="flex items-start gap-2.5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-800">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 mt-0.5" />
                  <span>{infoMessage}</span>
                </div>
              )}

              {errorMessage && (
                <div className="flex items-start gap-2.5 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600 mt-0.5" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {isCurrentUserMatchingInvite && !mfaChallengeToken ? (
                <div className="space-y-4">
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-4 text-xs text-emerald-900 space-y-1">
                    <p className="font-bold">Sessão ativa identificada</p>
                    <p>
                      Você já está conectado como{" "}
                      <strong>{authProfile?.email}</strong>. Clique abaixo para
                      vincular sua conta à empresa{" "}
                      <strong>{invitation.companyName}</strong>.
                    </p>
                  </div>

                  <Button
                    type="button"
                    disabled={isBusy}
                    onClick={handleAcceptWithCurrentSession}
                    className="w-full h-10 bg-slate-900 hover:bg-slate-800 text-white font-semibold gap-2"
                  >
                    {isBusy ? (
                      <span>Aceitando convite...</span>
                    ) : (
                      <>
                        <span>Aceitar convite e acessar workspace</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                </div>
              ) : mfaChallengeToken ? (
                <form onSubmit={handleMfaSubmit} className="space-y-4">
                  <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
                    <span>Validade do código</span>
                    <span
                      className={`font-mono font-bold ${
                        mfaExpiresIn > 30 ? "text-slate-800" : "text-rose-600"
                      }`}
                    >
                      {formatCountdown(mfaExpiresIn)}
                    </span>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="invite-mfa-code"
                      className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                    >
                      <ShieldCheck className="h-3.5 w-3.5 text-slate-400" />
                      Código de verificação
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
                      className="border-slate-300 text-center font-mono text-lg tracking-widest"
                      autoComplete="one-time-code"
                    />
                  </div>

                  <Button
                    type="submit"
                    disabled={isBusy || mfaExpiresIn <= 0}
                    className="w-full h-10 bg-slate-900 hover:bg-slate-800 text-white font-semibold gap-2"
                  >
                    {isBusy ? (
                      <span>Validando e entrando...</span>
                    ) : (
                      <>
                        <span>Verificar e aceitar convite</span>
                        <ArrowRight className="h-4 w-4" />
                      </>
                    )}
                  </Button>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      disabled={isBusy}
                      onClick={() => {
                        setMfaChallengeToken(null)
                        setMfaCode("")
                      }}
                      className="text-xs text-slate-600 gap-1.5"
                    >
                      <ArrowLeft className="h-3.5 w-3.5" />
                      Voltar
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
                      className="text-xs gap-1.5"
                    >
                      <RefreshCw
                        className={`h-3.5 w-3.5 ${
                          resendMfaMutation.isPending ? "animate-spin" : ""
                        }`}
                      />
                      {resendCooldown > 0
                        ? `Reenviar (${resendCooldown}s)`
                        : "Reenviar código"}
                    </Button>
                  </div>
                </form>
              ) : (
                <>
                  {isAuthenticated && authProfile?.email && (
                    <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                      Você está autenticado como{" "}
                      <strong>{authProfile.email}</strong>, mas este convite é
                      exclusivo para <strong>{invitation.invitedEmail}</strong>.
                      Entre com a conta convidada abaixo.
                    </div>
                  )}

                  {/* Seletor de Fluxo */}
                  <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-slate-100 p-1">
                    <Button
                      type="button"
                      variant="unstyled"
                      size="auto"
                      onClick={() => switchMode("register")}
                      className={`rounded-lg py-2 px-3 text-xs font-bold transition-all ${
                        mode === "register"
                          ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Primeiro acesso
                    </Button>
                    <Button
                      type="button"
                      variant="unstyled"
                      size="auto"
                      onClick={() => switchMode("login")}
                      className={`rounded-lg py-2 px-3 text-xs font-bold transition-all ${
                        mode === "login"
                          ? "bg-white text-slate-900 shadow-xs ring-1 ring-slate-200"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      Já tenho conta
                    </Button>
                  </div>

                  {/* E-mail bloqueado do convite */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <Mail className="h-3.5 w-3.5 text-slate-400" />
                      E-mail do convite
                    </label>
                    <Input
                      type="email"
                      value={invitation.invitedEmail}
                      disabled
                      readOnly
                      className="bg-slate-100 text-slate-700 font-medium border-slate-200 cursor-not-allowed"
                    />
                  </div>

                  {mode === "register" ? (
                    <form onSubmit={handleRegisterSubmit} className="space-y-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="invite-full-name"
                          className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                        >
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          Nome completo
                        </label>
                        <Input
                          id="invite-full-name"
                          type="text"
                          value={fullName}
                          onChange={(e) => setFullName(e.target.value)}
                          disabled={isBusy}
                          placeholder="Seu nome completo"
                          autoComplete="name"
                        />
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="invite-password"
                          className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                        >
                          <KeyRound className="h-3.5 w-3.5 text-slate-400" />
                          Crie sua senha (mínimo 8 caracteres)
                        </label>
                        <div className="relative">
                          <Input
                            id="invite-password"
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isBusy}
                            placeholder="••••••••"
                            className="pr-10"
                            autoComplete="new-password"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-400 hover:text-slate-600"
                            tabIndex={-1}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <div className="space-y-1.5">
                        <label
                          htmlFor="invite-confirm-password"
                          className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                        >
                          <Lock className="h-3.5 w-3.5 text-slate-400" />
                          Confirmar senha
                        </label>
                        <Input
                          id="invite-confirm-password"
                          type={showPassword ? "text" : "password"}
                          value={confirmPassword}
                          onChange={(e) => setConfirmPassword(e.target.value)}
                          disabled={isBusy}
                          placeholder="••••••••"
                          autoComplete="new-password"
                        />
                      </div>

                      <Button
                        type="submit"
                        disabled={isBusy}
                        className="w-full h-10 bg-slate-900 hover:bg-slate-800 text-white font-semibold gap-2"
                      >
                        {isBusy ? (
                          <span>Criando conta e ativando acesso...</span>
                        ) : (
                          <>
                            <span>Criar conta e aceitar convite</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </Button>
                    </form>
                  ) : (
                    <form onSubmit={handleLoginSubmit} className="space-y-4">
                      <div className="space-y-1.5">
                        <label
                          htmlFor="invite-login-password"
                          className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                        >
                          <Lock className="h-3.5 w-3.5 text-slate-400" />
                          Senha da sua conta
                        </label>
                        <div className="relative">
                          <Input
                            id="invite-login-password"
                            type={showPassword ? "text" : "password"}
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            disabled={isBusy}
                            placeholder="••••••••"
                            className="pr-10"
                            autoComplete="current-password"
                          />
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon"
                            onClick={() => setShowPassword((prev) => !prev)}
                            className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-400 hover:text-slate-600"
                            tabIndex={-1}
                          >
                            {showPassword ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </Button>
                        </div>
                      </div>

                      <Button
                        type="submit"
                        disabled={isBusy}
                        className="w-full h-10 bg-slate-900 hover:bg-slate-800 text-white font-semibold gap-2"
                      >
                        {isBusy ? (
                          <span>Autenticando e aceitando...</span>
                        ) : (
                          <>
                            <span>Entrar e aceitar convite</span>
                            <ArrowRight className="h-4 w-4" />
                          </>
                        )}
                      </Button>
                    </form>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}
