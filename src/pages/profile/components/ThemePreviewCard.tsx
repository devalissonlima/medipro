import { Check, Moon, Sun } from "lucide-react"
import { StatusBadge } from "@/components/shared/StatusBadge"
import type { ThemeDefinition } from "@/config/themes"
import { cn } from "@/lib/utils"

interface ThemePreviewCardProps {
  theme: ThemeDefinition
  isActive: boolean
  onSelect: (themeId: string) => void
}

export function ThemePreviewCard({
  theme,
  isActive,
  onSelect,
}: ThemePreviewCardProps) {
  const { previewTokens } = theme
  const isDarkTheme = theme.colorScheme === "dark"

  return (
    <button
      type="button"
      data-theme-preview="true"
      onClick={() => onSelect(theme.id)}
      aria-pressed={isActive}
      className={cn(
        "group relative flex w-full flex-col overflow-hidden rounded-2xl border-2 text-left transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2",
        isActive
          ? "border-primary bg-card ring-2 ring-primary/15 shadow-card"
          : "border-border bg-card shadow-2xs hover:border-primary/45 hover:shadow-card"
      )}
    >
      {/* Área de Mini-Preview Esquemático (Wireframe limpo sem poluição de texto) */}
      <div className="w-full border-b border-border bg-muted/40 p-3.5 sm:p-4">
        <div
          className="flex h-44 w-full overflow-hidden rounded-xl shadow-xs"
          style={{
            border: `1px solid ${previewTokens.border}`,
            backgroundColor: previewTokens.canvasBg,
          }}
        >
          {/* Mini-Sidebar à esquerda */}
          <div
            className="flex h-full w-[26%] shrink-0 flex-col justify-between p-2.5"
            style={{
              backgroundColor: previewTokens.sidebarBg,
              borderRight: `1px solid ${previewTokens.border}`,
            }}
          >
            <div className="space-y-3">
              {/* Quadradinho âmbar do logo + traço da marca */}
              <div className="flex items-center gap-1.5">
                <span
                  className="h-3.5 w-3.5 shrink-0 rounded-[4px]"
                  style={{ backgroundColor: previewTokens.primary }}
                />
                <span
                  className="h-1.5 w-9 rounded-full"
                  style={{ backgroundColor: "rgba(248, 250, 252, 0.78)" }}
                />
              </div>

              {/* Itens do Menu: 1 Ativo + 4 Inativos */}
              <div className="space-y-1.5">
                <div
                  className="relative flex h-5 items-center gap-1.5 overflow-hidden rounded-md px-1.5"
                  style={{ backgroundColor: previewTokens.sidebarActive }}
                >
                  <span
                    className="absolute inset-y-1 left-0 w-[2px] rounded-r-full"
                    style={{ backgroundColor: previewTokens.primary }}
                  />
                  <span
                    className="h-2 w-2 rounded-[2px]"
                    style={{ backgroundColor: previewTokens.primary }}
                  />
                  <span
                    className="h-1.5 w-8 rounded-full"
                    style={{ backgroundColor: previewTokens.primary }}
                  />
                </div>

                {[
                  { icon: "rgba(148, 163, 184, 0.45)", width: "70%" },
                  { icon: "rgba(148, 163, 184, 0.45)", width: "58%" },
                  { icon: "rgba(148, 163, 184, 0.45)", width: "76%" },
                  { icon: "rgba(148, 163, 184, 0.45)", width: "50%" },
                ].map((row, idx) => (
                  <div
                    key={idx}
                    className="flex h-3.5 items-center gap-1.5 px-1.5"
                  >
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-[2px]"
                      style={{ backgroundColor: row.icon }}
                    />
                    <span
                      className="h-1.5 rounded-full"
                      style={{
                        width: row.width,
                        backgroundColor: "rgba(148, 163, 184, 0.32)",
                      }}
                    />
                  </div>
                ))}
              </div>
            </div>

            {/* Mini Perfil no rodapé da sidebar */}
            <div className="flex items-center gap-1.5 pt-2 border-t border-white/10">
              <span
                className="h-3 w-3 shrink-0 rounded-full"
                style={{ backgroundColor: "rgba(148, 163, 184, 0.35)" }}
              />
              <span
                className="h-1.5 w-8 rounded-full"
                style={{ backgroundColor: "rgba(148, 163, 184, 0.3)" }}
              />
            </div>
          </div>

          {/* Mini-Área Principal à direita */}
          <div
            className="flex flex-1 flex-col gap-2 p-2.5 min-w-0"
            style={{ backgroundColor: previewTokens.canvasBg }}
          >
            {/* Mini Banner Superior */}
            <div
              className="relative flex items-center justify-between overflow-hidden rounded-lg px-2.5 py-2"
              style={{
                backgroundColor: previewTokens.cardBg,
                border: `1px solid ${previewTokens.border}`,
              }}
            >
              <span
                className="absolute inset-y-0 left-0 w-1"
                style={{ backgroundColor: previewTokens.primary }}
              />
              <div className="space-y-1 pl-1">
                <div
                  className="h-2 w-20 rounded-full"
                  style={{
                    backgroundColor: previewTokens.textPrimary,
                    opacity: 0.85,
                  }}
                />
                <div
                  className="h-1.5 w-28 rounded-full"
                  style={{
                    backgroundColor: previewTokens.textMuted,
                    opacity: 0.55,
                  }}
                />
              </div>
              <span
                className="h-4 w-10 shrink-0 rounded-md"
                style={{ backgroundColor: previewTokens.primary }}
              />
            </div>

            {/* Linha com 3 Mini-Cards de KPI */}
            <div className="grid grid-cols-3 gap-1.5">
              {[0, 1, 2].map((kpiIdx) => (
                <div
                  key={kpiIdx}
                  className="space-y-1.5 rounded-lg p-2"
                  style={{
                    backgroundColor: previewTokens.cardBg,
                    border: `1px solid ${previewTokens.border}`,
                  }}
                >
                  <div className="flex items-center justify-between gap-1">
                    <span
                      className="h-1.5 w-7 rounded-full"
                      style={{
                        backgroundColor: previewTokens.textMuted,
                        opacity: 0.5,
                      }}
                    />
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{
                        backgroundColor: previewTokens.primary,
                        opacity: kpiIdx === 0 ? 1 : 0.65,
                      }}
                    />
                  </div>
                  <div
                    className="h-2.5 w-10 rounded-sm"
                    style={{
                      backgroundColor: previewTokens.textPrimary,
                      opacity: 0.85,
                    }}
                  />
                </div>
              ))}
            </div>

            {/* Bloco Inferior simulando Histórico / Conteúdo */}
            <div
              className="flex flex-1 flex-col justify-center gap-1.5 rounded-lg p-2.5"
              style={{
                backgroundColor: previewTokens.cardBg,
                border: `1px solid ${previewTokens.border}`,
              }}
            >
              {[
                { dot: previewTokens.primary, w1: "52%", w2: "18%" },
                { dot: previewTokens.textMuted, w1: "66%", w2: "14%" },
                { dot: previewTokens.textMuted, w1: "44%", w2: "20%" },
              ].map((line, idx) => (
                <div
                  key={idx}
                  className="flex items-center justify-between gap-2"
                >
                  <div className="flex items-center gap-1.5 flex-1 min-w-0">
                    <span
                      className="h-1.5 w-1.5 shrink-0 rounded-full"
                      style={{
                        backgroundColor: line.dot,
                        opacity: idx === 0 ? 1 : 0.55,
                      }}
                    />
                    <span
                      className="h-1.5 rounded-full"
                      style={{
                        width: line.w1,
                        backgroundColor: previewTokens.textPrimary,
                        opacity: 0.72,
                      }}
                    />
                  </div>
                  <span
                    className="h-1.5 shrink-0 rounded-full"
                    style={{
                      width: line.w2,
                      backgroundColor: previewTokens.textMuted,
                      opacity: 0.45,
                    }}
                  />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Rodapé do Card: Nome, Descrição e Indicador de Seleção */}
      <div className="flex flex-1 items-start justify-between gap-3 bg-card p-4">
        <div className="space-y-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-border bg-muted/60 text-primary">
              {isDarkTheme ? (
                <Moon className="h-3.5 w-3.5" strokeWidth={1.75} />
              ) : (
                <Sun className="h-3.5 w-3.5" strokeWidth={1.75} />
              )}
            </span>
            <h3 className="font-display text-sm font-bold text-foreground">
              {theme.name}
            </h3>
          </div>
          <p className="text-xs text-muted-foreground leading-relaxed">
            {theme.description}
          </p>
        </div>

        <div className="shrink-0 pt-0.5">
          {isActive ? (
            <StatusBadge
              status="active"
              label="Ativo"
              showDot={false}
              size="sm"
              className="gap-1 bg-primary/15 text-primary border-primary/35 dark:bg-primary/20 dark:text-primary dark:border-primary/40"
            />
          ) : (
            <span
              aria-hidden="true"
              className="inline-flex h-5 w-5 items-center justify-center rounded-full border border-border bg-muted/40 text-transparent group-hover:border-primary/50 transition-colors"
            >
              <Check className="h-3 w-3" strokeWidth={2} />
            </span>
          )}
        </div>
      </div>
    </button>
  )
}
