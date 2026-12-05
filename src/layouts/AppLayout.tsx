import { useState } from "react"
import { Outlet, useLocation } from "react-router-dom"
import { X } from "lucide-react"
import { BottomTabBar } from "./BottomTabBar"
import { Sidebar } from "./Sidebar"
import { Header } from "./Header"
import { Button } from "@/components/ui/button"
import { useRealtimeSync } from "@/hooks/useRealtimeSync"
import { cn } from "@/lib/utils"

const SIDEBAR_STORAGE_KEY = "medipro:sidebar-collapsed"

function readStoredSidebarCollapsed(): boolean {
  if (typeof window === "undefined") return false
  try {
    return window.localStorage.getItem(SIDEBAR_STORAGE_KEY) === "true"
  } catch {
    return false
  }
}

export function AppLayout() {
  useRealtimeSync()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(() =>
    readStoredSidebarCollapsed()
  )
  const location = useLocation()

  const toggleMobileMenu = () => setMobileMenuOpen((prev) => !prev)
  const closeMobileMenu = () => setMobileMenuOpen(false)

  const isFocusedFormRoute =
    location.pathname === "/medicoes/nova" ||
    location.pathname.startsWith("/medicoes/editar/") ||
    location.pathname === "/orcamentos/novo" ||
    /^\/orcamentos\/[^/]+\/editar$/.test(location.pathname) ||
    location.pathname === "/projetos/novo"

  const showBottomTabBar = !isFocusedFormRoute

  const toggleSidebarCollapse = () => {
    setSidebarCollapsed((prev) => {
      const next = !prev
      try {
        window.localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
      } catch {
        // ignore storage errors
      }
      return next
    })
  }

  return (
    <div className="flex h-[100dvh] w-full overflow-hidden bg-background font-sans antialiased text-foreground print:h-auto print:overflow-visible print:bg-white print:text-slate-900">
      {/* Desktop Sidebar */}
      <div className="hidden lg:flex lg:shrink-0 print:hidden">
        <Sidebar
          collapsed={sidebarCollapsed}
          onToggleCollapse={toggleSidebarCollapse}
        />
      </div>

      {/* Mobile Drawer Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-40 bg-black/65 backdrop-blur-sm lg:hidden transition-opacity print:hidden"
          onClick={closeMobileMenu}
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <div
        data-sidebar="true"
        className={`fixed inset-y-0 left-0 z-50 flex w-72 transform flex-col bg-sidebar pt-safe pb-safe transition-transform duration-200 ease-in-out lg:hidden print:hidden ${
          mobileMenuOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <Button
          type="button"
          variant="unstyled"
          size="auto"
          onClick={closeMobileMenu}
          className="absolute right-2.5 top-3 z-10 flex h-11 w-11 items-center justify-center rounded-lg text-sidebar-muted hover:bg-sidebar-accent hover:text-sidebar-foreground"
          aria-label="Fechar menu"
        >
          <X className="h-5 w-5" strokeWidth={1.75} />
        </Button>
        <Sidebar onNavigate={closeMobileMenu} className="w-72" />
      </div>

      {/* Main Content Area */}
      <div className="flex flex-1 flex-col min-w-0 overflow-hidden print:overflow-visible">
        <Header
          onToggleMobileMenu={toggleMobileMenu}
          showBottomTabBar={showBottomTabBar}
        />
        <main
          className={cn(
            "flex-1 overflow-y-auto overflow-x-clip bg-background print:overflow-visible print:bg-white print:pb-0",
            showBottomTabBar &&
              "pb-[calc(4.5rem+env(safe-area-inset-bottom))] md:pb-0"
          )}
        >
          <div
            key={location.pathname}
            className="animate-in fade-in duration-200 min-h-full flex flex-col print:min-h-0"
          >
            <Outlet />
          </div>
        </main>
        {showBottomTabBar && (
          <BottomTabBar
            isMenuOpen={mobileMenuOpen}
            onOpenMenu={toggleMobileMenu}
          />
        )}
      </div>
    </div>
  )
}
