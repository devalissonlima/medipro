import { useSearchParams } from "react-router-dom"
import {
  Building2,
  Layers,
  Palette,
  PenTool,
  ShieldCheck,
} from "lucide-react"
import { BrandIdentityFormTab } from "@/components/shared/BrandIdentityFormTab"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { ServicesPage } from "@/pages/services/ServicesPage"
import { WorkspacesSettingsTab } from "./components/WorkspacesSettingsTab"

type SettingsTab =
  | "branding"
  | "signature"
  | "policies"
  | "catalog"
  | "workspaces"

const SETTINGS_TABS: Array<{
  id: SettingsTab
  label: string
  icon: typeof Palette
}> = [
  { id: "branding", label: "Personalização", icon: Palette },
  { id: "signature", label: "Assinatura", icon: PenTool },
  { id: "policies", label: "Políticas e Termos", icon: ShieldCheck },
  { id: "catalog", label: "Catálogo Geral de Serviços", icon: Layers },
  { id: "workspaces", label: "Workspaces", icon: Building2 },
]

function isValidSettingsTab(value: string | null): value is SettingsTab {
  return SETTINGS_TABS.some((tab) => tab.id === value)
}

export function SettingsPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const rawTab = searchParams.get("tab")
  const activeTab: SettingsTab = isValidSettingsTab(rawTab) ? rawTab : "branding"

  const handleSelectTab = (tab: SettingsTab) => {
    setSearchParams(tab === "branding" ? {} : { tab }, { replace: true })
  }

  return (
    <PageContainer className="space-y-6 pb-20">
      <PageHeader
        title="Configurações do Workspace"
        description="Personalização timbrada, assinatura digital oficial, políticas operacionais, catálogo geral e workspaces."
      />

      <div className="border-b border-border">
        <nav className="-mb-px flex space-x-5 md:space-x-6 overflow-x-auto flex-nowrap scrollbar-none">
          {SETTINGS_TABS.map((tab) => {
            const Icon = tab.icon
            const isActive = activeTab === tab.id
            return (
              <Button
                key={tab.id}
                type="button"
                variant="unstyled"
                size="auto"
                onClick={() => handleSelectTab(tab.id)}
                className={`flex min-h-11 md:min-h-0 items-center gap-2 py-3 px-1 border-b-2 font-semibold text-xs transition-colors shrink-0 ${
                  isActive
                    ? "border-primary text-foreground"
                    : "border-transparent text-muted-foreground hover:text-foreground hover:border-border"
                }`}
              >
                <Icon
                  className={`h-4 w-4 ${
                    isActive ? "text-primary" : "text-muted-foreground"
                  }`}
                  strokeWidth={1.75}
                />
                <span>{tab.label}</span>
              </Button>
            )
          })}
        </nav>
      </div>

      {activeTab === "branding" && <BrandIdentityFormTab section="branding" />}
      {activeTab === "signature" && <BrandIdentityFormTab section="signature" />}
      {activeTab === "policies" && <BrandIdentityFormTab section="policies" />}
      {activeTab === "catalog" && <ServicesPage embedded />}
      {activeTab === "workspaces" && <WorkspacesSettingsTab />}
    </PageContainer>
  )
}

export default SettingsPage
