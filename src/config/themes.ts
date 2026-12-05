export type ThemeColorScheme = "light" | "dark"

export interface ThemePreviewTokens {
  sidebarBg: string
  sidebarActive: string
  canvasBg: string
  cardBg: string
  primary: string
  textPrimary: string
  textMuted: string
  border: string
}

export interface ThemeDefinition {
  id: string
  name: string
  description: string
  colorScheme: ThemeColorScheme
  previewTokens: ThemePreviewTokens
}

export const DEFAULT_THEME_ID = "light"
export const THEME_STORAGE_KEY = "medipro:theme"

export const THEME_DEFINITIONS: readonly ThemeDefinition[] = [
  {
    id: "light",
    name: "Claro (Padrão)",
    description:
      "Fundo claro industrial com sidebar Deep Navy e destaques em âmbar técnico. Ideal para uso diurno e escritórios.",
    colorScheme: "light",
    previewTokens: {
      sidebarBg: "#0B1120",
      sidebarActive: "#152036",
      canvasBg: "#F8FAFC",
      cardBg: "#FFFFFF",
      primary: "#D97706",
      textPrimary: "#0F172A",
      textMuted: "#64748B",
      border: "rgba(15, 23, 42, 0.08)",
    },
  },
  {
    id: "dark",
    name: "Escuro",
    description:
      "Superfícies de baixo brilho em grafite profundo e âmbar de alta leitura para uso prolongado sem fadiga visual.",
    colorScheme: "dark",
    previewTokens: {
      sidebarBg: "#060911",
      sidebarActive: "#131C2E",
      canvasBg: "#090D16",
      cardBg: "#111827",
      primary: "#F59E0B",
      textPrimary: "#F8FAFC",
      textMuted: "#94A3B8",
      border: "rgba(248, 250, 252, 0.08)",
    },
  },
] as const

export function getThemeById(themeId?: string | null): ThemeDefinition {
  const found = THEME_DEFINITIONS.find((theme) => theme.id === themeId)
  return found ?? THEME_DEFINITIONS[0]
}
