import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react"
import {
  DEFAULT_THEME_ID,
  THEME_DEFINITIONS,
  THEME_STORAGE_KEY,
  getThemeById,
  type ThemeColorScheme,
  type ThemeDefinition,
} from "@/config/themes"

interface ThemeContextValue {
  themeId: string
  activeTheme: ThemeDefinition
  themes: readonly ThemeDefinition[]
  colorScheme: ThemeColorScheme
  setTheme: (themeId: string) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readStoredThemeId(): string {
  if (typeof window === "undefined") {
    return DEFAULT_THEME_ID
  }
  try {
    const raw = window.localStorage.getItem(THEME_STORAGE_KEY)
    return getThemeById(raw).id
  } catch {
    return DEFAULT_THEME_ID
  }
}

function applyThemeToDocument(theme: ThemeDefinition): void {
  if (typeof document === "undefined") return
  const root = document.documentElement
  root.setAttribute("data-theme", theme.id)
  root.classList.toggle("dark", theme.colorScheme === "dark")
  root.style.colorScheme = theme.colorScheme
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [themeId, setThemeId] = useState<string>(() => readStoredThemeId())

  const activeTheme = useMemo(() => getThemeById(themeId), [themeId])

  useLayoutEffect(() => {
    applyThemeToDocument(activeTheme)
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, activeTheme.id)
    } catch {
      // ignore storage quota / privacy mode errors
    }
  }, [activeTheme])

  useEffect(() => {
    const handleStorage = (event: StorageEvent) => {
      if (event.key !== THEME_STORAGE_KEY) return
      const next = getThemeById(event.newValue)
      setThemeId(next.id)
    }

    window.addEventListener("storage", handleStorage)
    return () => window.removeEventListener("storage", handleStorage)
  }, [])

  const setTheme = useCallback((nextId: string) => {
    const resolved = getThemeById(nextId)
    setThemeId(resolved.id)
  }, [])

  const value = useMemo<ThemeContextValue>(
    () => ({
      themeId: activeTheme.id,
      activeTheme,
      themes: THEME_DEFINITIONS,
      colorScheme: activeTheme.colorScheme,
      setTheme,
    }),
    [activeTheme, setTheme]
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) {
    throw new Error("useTheme deve ser utilizado dentro de <ThemeProvider>.")
  }
  return ctx
}
