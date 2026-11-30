import * as React from "react"
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  HardHat,
  KeyRound,
  Lock,
  Mail,
  RefreshCw,
  ShieldCheck,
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
import { useAuthLogic } from "../hooks/useAuthLogic"

function formatCountdown(totalSeconds: number): string {
  const mins = Math.floor(totalSeconds / 60)
  const secs = totalSeconds % 60
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`
}

export function LoginForm() {
  const {
    step,
    goToStep,
    email,
    setEmail,
    password,
    setPassword,
    mfaCode,
    setMfaCode,
    mfaExpiresIn,
    resendCooldown,
    isResendingMfa,
    resetCode,
    setResetCode,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    isLoading,
    errorMessage,
    infoMessage,
    handleCredentialsSubmit,
    handleMfaSubmit,
    handleResendMfa,
    handleForgotSubmit,
    handleResetSubmit,
  } = useAuthLogic()

  const [showPassword, setShowPassword] = React.useState(false)

  const headerConfig = {
    credentials: {
      title: "Acesse o MediPro",
      description: "Plataforma B2B de medições, obras e controle operacional.",
    },
    mfa: {
      title: "Verificação em 2 Etapas",
      description: `Digite o código enviado para ${email || "seu e-mail"}.`,
    },
    forgot: {
      title: "Recuperar Senha",
      description: "Informe seu e-mail corporativo para receber o código.",
    },
    reset: {
      title: "Definir Nova Senha",
      description: "Informe o código recebido e crie uma nova senha segura.",
    },
  }[step]

  return (
    <Card className="w-full max-w-lg border-slate-200 shadow-xl shadow-slate-200/50 bg-white">
      <CardHeader className="space-y-2 pb-5 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-amber-500 text-slate-950 font-bold shadow-md shadow-amber-500/20 mb-1">
          {step === "mfa" ? (
            <ShieldCheck className="h-6 w-6" />
          ) : step === "forgot" || step === "reset" ? (
            <KeyRound className="h-6 w-6" />
          ) : (
            <HardHat className="h-6 w-6" />
          )}
        </div>
        <CardTitle className="text-2xl font-bold tracking-tight text-slate-900">
          {headerConfig.title}
        </CardTitle>
        <CardDescription className="text-slate-500 text-sm">
          {headerConfig.description}
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-5">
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

        {step === "credentials" && (
          <form onSubmit={handleCredentialsSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="login-email"
                className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                E-mail corporativo
              </label>
              <Input
                id="login-email"
                type="email"
                placeholder="seu.email@empresa.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="border-slate-300 focus-visible:ring-amber-500"
                autoComplete="email"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="login-password"
                  className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
                >
                  <Lock className="h-3.5 w-3.5 text-slate-400" />
                  Senha de acesso
                </label>
                <Button
                  type="button"
                  variant="link"
                  size="sm"
                  onClick={() => goToStep("forgot")}
                  className="h-auto p-0 text-xs font-medium text-amber-700 hover:text-amber-800"
                >
                  Esqueci minha senha
                </Button>
              </div>
              <div className="relative">
                <Input
                  id="login-password"
                  type={showPassword ? "text" : "password"}
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  disabled={isLoading}
                  className="border-slate-300 pr-10 focus-visible:ring-amber-500"
                  autoComplete="current-password"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 text-slate-400 hover:text-slate-600"
                  tabIndex={-1}
                  aria-label="Mostrar ou ocultar senha"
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
              disabled={isLoading}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-2.5 h-10 shadow-sm gap-2 transition-colors"
            >
              {isLoading ? (
                <span>Autenticando...</span>
              ) : (
                <>
                  <span>Entrar na plataforma</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>
          </form>
        )}

        {step === "mfa" && (
          <form onSubmit={handleMfaSubmit} className="space-y-4">
            <div className="flex items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-xs text-slate-600">
              <span>Validade do desafio MFA</span>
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
                htmlFor="mfa-code"
                className="text-xs font-semibold text-slate-700"
              >
                Código de verificação
              </label>
              <Input
                id="mfa-code"
                type="text"
                inputMode="numeric"
                maxLength={12}
                placeholder="000000"
                value={mfaCode}
                onChange={(e) => setMfaCode(e.target.value)}
                disabled={isLoading}
                className="border-slate-300 text-center font-mono text-lg tracking-widest focus-visible:ring-amber-500"
                autoComplete="one-time-code"
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading || mfaExpiresIn <= 0}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium h-10 gap-2"
            >
              {isLoading ? (
                <span>Validando código...</span>
              ) : (
                <>
                  <span>Verificar e acessar</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <div className="flex items-center justify-between gap-2 pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => goToStep("credentials")}
                disabled={isLoading}
                className="text-xs text-slate-600 gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar ao login
              </Button>

              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={handleResendMfa}
                disabled={resendCooldown > 0 || isResendingMfa || isLoading}
                className="text-xs gap-1.5"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${isResendingMfa ? "animate-spin" : ""}`}
                />
                {resendCooldown > 0
                  ? `Reenviar (${resendCooldown}s)`
                  : isResendingMfa
                    ? "Reenviando..."
                    : "Reenviar código"}
              </Button>
            </div>
          </form>
        )}

        {step === "forgot" && (
          <form onSubmit={handleForgotSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="forgot-email"
                className="text-xs font-semibold text-slate-700 flex items-center gap-1.5"
              >
                <Mail className="h-3.5 w-3.5 text-slate-400" />
                E-mail da conta
              </label>
              <Input
                id="forgot-email"
                type="email"
                placeholder="seu.email@empresa.com.br"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="border-slate-300 focus-visible:ring-amber-500"
                autoComplete="email"
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium h-10 gap-2"
            >
              {isLoading ? (
                <span>Enviando código...</span>
              ) : (
                <>
                  <span>Enviar código de recuperação</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <div className="flex items-center justify-between pt-1">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => goToStep("credentials")}
                disabled={isLoading}
                className="text-xs text-slate-600 gap-1.5"
              >
                <ArrowLeft className="h-3.5 w-3.5" />
                Voltar
              </Button>
              <Button
                type="button"
                variant="link"
                size="sm"
                onClick={() => goToStep("reset")}
                disabled={isLoading}
                className="text-xs text-amber-700"
              >
                Já tenho o código
              </Button>
            </div>
          </form>
        )}

        {step === "reset" && (
          <form onSubmit={handleResetSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label
                htmlFor="reset-email"
                className="text-xs font-semibold text-slate-700"
              >
                E-mail corporativo
              </label>
              <Input
                id="reset-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isLoading}
                className="border-slate-300 focus-visible:ring-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-code"
                className="text-xs font-semibold text-slate-700"
              >
                Código de recuperação
              </label>
              <Input
                id="reset-code"
                type="text"
                placeholder="Digite o código recebido"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value)}
                disabled={isLoading}
                className="border-slate-300 font-mono focus-visible:ring-amber-500"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-new-password"
                className="text-xs font-semibold text-slate-700"
              >
                Nova senha (mínimo 8 caracteres)
              </label>
              <Input
                id="reset-new-password"
                type="password"
                placeholder="••••••••"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                disabled={isLoading}
                className="border-slate-300 focus-visible:ring-amber-500"
                autoComplete="new-password"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="reset-confirm-password"
                className="text-xs font-semibold text-slate-700"
              >
                Confirmar nova senha
              </label>
              <Input
                id="reset-confirm-password"
                type="password"
                placeholder="••••••••"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                disabled={isLoading}
                className="border-slate-300 focus-visible:ring-amber-500"
                autoComplete="new-password"
              />
            </div>

            <Button
              type="submit"
              disabled={isLoading}
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium h-10 gap-2"
            >
              {isLoading ? (
                <span>Redefinindo senha...</span>
              ) : (
                <>
                  <span>Salvar nova senha</span>
                  <ArrowRight className="h-4 w-4" />
                </>
              )}
            </Button>

            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => goToStep("credentials")}
              disabled={isLoading}
              className="text-xs text-slate-600 gap-1.5 w-full"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar para o login
            </Button>
          </form>
        )}
      </CardContent>
    </Card>
  )
}
