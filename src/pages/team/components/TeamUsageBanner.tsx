import { AlertTriangle, ArrowUpRight, Users } from "lucide-react"
import { useNavigate } from "react-router-dom"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import type { TeamPlanUsage } from "@/types/team"

interface TeamUsageBannerProps {
  usage: TeamPlanUsage & {
    percentage: number
    isAtLimit: boolean
    isNearLimit: boolean
  }
}

export function TeamUsageBanner({ usage }: TeamUsageBannerProps) {
  const navigate = useNavigate()

  const getProgressColor = () => {
    if (usage.isAtLimit) return "bg-rose-500"
    if (usage.isNearLimit) return "bg-amber-500"
    return "bg-emerald-500"
  }

  const availableLicenses = Math.max(0, usage.maxLicenses - usage.usedLicenses)

  return (
    <Card className="border-border bg-card shadow-card overflow-hidden">
      <CardContent className="p-4 sm:p-5">
        <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="space-y-2 flex-1 max-w-xl w-full">
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-primary/25 bg-primary/10 text-primary shrink-0">
                <Users className="h-4 w-4" strokeWidth={1.75} />
              </div>
              <h3 className="font-display text-sm font-bold text-foreground">
                Capacidade de Usuários &amp; Licenças do Plano
              </h3>
              <Badge
                variant="outline"
                className="text-[10px] font-semibold bg-secondary text-foreground border-border"
              >
                {usage.planName}
              </Badge>
            </div>

            <div className="space-y-1">
              <div className="flex justify-between items-center text-xs tabular-nums">
                <span className="font-semibold text-foreground/90">
                  {usage.usedLicenses} de {usage.maxLicenses} vagas utilizadas
                </span>
                <span className="text-muted-foreground font-mono text-[11px]">
                  {usage.percentage}% ocupado
                </span>
              </div>

              <div className="w-full h-2.5 rounded-full bg-muted overflow-hidden border border-border/60">
                <div
                  className={`h-full transition-all duration-300 rounded-full ${getProgressColor()}`}
                  style={{ width: `${usage.percentage}%` }}
                />
              </div>
            </div>

            <p className="text-xs text-muted-foreground tabular-nums">
              {usage.isAtLimit ? (
                <span className="text-rose-600 dark:text-rose-400 font-medium flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  Limite de licenças do plano atingido. Exclua um usuário ou faça
                  upgrade para cadastrar novos acessos.
                </span>
              ) : usage.isNearLimit ? (
                <span className="text-amber-700 dark:text-amber-300 font-medium flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5 shrink-0" strokeWidth={1.75} />
                  Restam apenas {availableLicenses}{" "}
                  {availableLicenses === 1
                    ? "vaga disponível"
                    : "vagas disponíveis"}{" "}
                  no seu plano atual.
                </span>
              ) : (
                <span>
                  Você ainda possui{" "}
                  <strong className="text-foreground">
                    {availableLicenses}{" "}
                    {availableLicenses === 1
                      ? "vaga disponível"
                      : "vagas disponíveis"}
                  </strong>{" "}
                  para convidar Supervisores ou Membros.
                </span>
              )}
            </p>
          </div>

          <div className="flex items-center gap-2 shrink-0 pt-1 md:pt-0">
            <Button
              type="button"
              variant="outline"
              onClick={() => navigate("/plano")}
              className="text-xs font-semibold h-9 px-4 gap-1.5"
            >
              <span>Gerenciar Plano</span>
              <ArrowUpRight className="h-4 w-4 text-muted-foreground" strokeWidth={1.75} />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
