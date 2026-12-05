import { Sparkles } from "lucide-react"
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { useTheme } from "@/providers/ThemeProvider"
import { ThemePreviewCard } from "./ThemePreviewCard"

export function ThemeSelectorGrid() {
  const { themeId, activeTheme, themes, setTheme } = useTheme()

  return (
    <Card className="border-border bg-card shadow-card">
      <CardHeader className="pb-4 border-b border-border/70">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div>
            <CardTitle className="text-lg flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-primary" strokeWidth={1.75} />
              <span>Aparência &amp; Temas da Interface</span>
            </CardTitle>
            <CardDescription className="text-xs mt-1">
              Escolha o esquema visual do MediPro para este dispositivo. A
              alteração é aplicada instantaneamente sem perder dados abertos.
            </CardDescription>
          </div>
          <span className="text-[11px] font-medium text-muted-foreground self-start sm:self-center rounded-lg border border-border bg-muted/50 px-2.5 py-1">
            Tema atual:{" "}
            <strong className="text-foreground">{activeTheme.name}</strong>
          </span>
        </div>
      </CardHeader>

      <CardContent className="pt-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {themes.map((theme) => (
            <ThemePreviewCard
              key={theme.id}
              theme={theme}
              isActive={theme.id === themeId}
              onSelect={setTheme}
            />
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
