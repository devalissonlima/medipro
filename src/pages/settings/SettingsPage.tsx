import { useState } from "react"
import { Layers, Palette } from "lucide-react"
import { BrandIdentityFormTab } from "@/components/shared/BrandIdentityFormTab"
import { PageContainer } from "@/components/shared/PageContainer"
import { PageHeader } from "@/components/shared/PageHeader"
import { Button } from "@/components/ui/button"
import { ServicesPage } from "@/pages/services/ServicesPage"

type SettingsTab = "branding" | "catalog"

export function SettingsPage() {
  const [activeTab, setActiveTab] = useState<SettingsTab>("branding")

  return (
    <PageContainer className="space-y-6 pb-20">
      <PageHeader
        title="Configurações do Workspace"
        description="Identidade visual timbrada, assinatura digital oficial, políticas de medição e catálogo base de serviços."
      />

      <div className="border-b border-slate-200">
        <nav className="-mb-px flex space-x-6 overflow-x-auto">
          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => setActiveTab("branding")}
            className={`flex items-center gap-2 py-3 px-1 border-b-2 font-semibold text-xs transition-colors shrink-0 ${
              activeTab === "branding"
                ? "border-amber-500 text-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            <Palette className="h-4 w-4 text-amber-500" />
            <span>Identidade, Assinatura &amp; Políticas</span>
          </Button>

          <Button
            type="button"
            variant="unstyled"
            size="auto"
            onClick={() => setActiveTab("catalog")}
            className={`flex items-center gap-2 py-3 px-1 border-b-2 font-semibold text-xs transition-colors shrink-0 ${
              activeTab === "catalog"
                ? "border-amber-500 text-slate-900"
                : "border-transparent text-slate-500 hover:text-slate-700 hover:border-slate-300"
            }`}
          >
            <Layers className="h-4 w-4 text-amber-500" />
            <span>Catálogo Geral de Serviços</span>
          </Button>
        </nav>
      </div>

      {activeTab === "branding" && <BrandIdentityFormTab />}
      {activeTab === "catalog" && <ServicesPage embedded />}
    </PageContainer>
  )
}

export default SettingsPage
