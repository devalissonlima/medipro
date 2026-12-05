import { useMemo, useRef, useState } from "react"
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Calendar,
  FolderKanban,
  Plus,
  Ruler,
  UserCheck,
} from "lucide-react"
import { PageContainer } from "@/components/shared/PageContainer"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Select } from "@/components/ui/select"
import { Skeleton } from "@/components/ui/skeleton"
import { useSmartBack } from "@/hooks/useSmartBack"
import type { ProjectScopeItemView } from "@/utils/projectMappers"
import { ClientSelector } from "./components/form/ClientSelector"
import {
  MeasurementItemPickerModal,
  type MeasurementScopeSelectOptions,
} from "./components/form/MeasurementItemPickerModal"
import { OperationalCostsCard } from "./components/form/OperationalCostsCard"
import { OutOfScopeServiceCard } from "./components/form/OutOfScopeServiceCard"
import { ServiceItemRow } from "./components/form/ServiceItemRow"
import { SummaryFooter } from "./components/form/SummaryFooter"
import { useMeasurementForm } from "./hooks/useMeasurementForm"

export function NewMeasurementPage() {
  const goBack = useSmartBack("/medicoes")
  const secIdRef = useRef<HTMLDivElement>(null)
  const secItemsRef = useRef<HTMLDivElement>(null)
  const secCostsRef = useRef<HTMLDivElement>(null)

  const scrollToSection = (ref: React.RefObject<HTMLDivElement | null>) => {
    ref.current?.scrollIntoView({ behavior: "smooth", block: "start" })
  }

  const {
    isEditing,
    isApproved,
    canSaveDraft,
    canFinalize,
    isLoadingInitial,
    hasPersonalCatalog,
    myCatalogItems,
    companyCatalogItems,
    availableServices,
    units,
    tenantMembers,
    canSelectLeader,
    leaderMembershipId,
    setLeaderMembershipId,
    title,
    setTitle,
    date,
    setDate,
    projectId,
    handleSelectProject,
    availableProjects,
    requiresProjectSelection,
    selectedProject,
    projectScopeItems,
    scopeItemExecutions,
    findScopeItem,
    clientId,
    clientName,
    setClientId,
    setClientName,
    isTeamContext,
    setIsTeamContext,
    items,
    operationalCosts,
    errors,
    isSubmitting,
    isImportingCatalogItem,
    servicesTotal,
    laborTotal,
    materialTotal,
    subcontractTotal,
    inScopeTotal,
    auditPendingTotal,
    costsTotal,
    grandTotal,
    addItemFromService,
    addItemFromScope,
    addOutOfScopeItem,
    addManualItem,
    updateItem,
    updateItemAuditField,
    removeItem,
    updateOperationalCost,
    handleSaveDraft,
    handleFinalizeAndShare,
  } = useMeasurementForm()

  const [isItemPickerOpen, setIsItemPickerOpen] = useState(false)
  const [pickerInitialTab, setPickerInitialTab] = useState<"scope" | "extras">(
    "scope"
  )

  const hasScope = projectScopeItems.length > 0

  const openItemPicker = (tab: "scope" | "extras") => {
    setPickerInitialTab(hasScope ? tab : "extras")
    setIsItemPickerOpen(true)
  }

  const scopeCatalogIndex = useMemo(() => {
    const ids = new Set<string>()
    const names = new Set<string>()
    for (const scope of projectScopeItems) {
      if (scope.catalogItemId) ids.add(scope.catalogItemId)
      if (scope.serviceName) names.add(scope.serviceName.trim().toLowerCase())
    }
    return { ids, names }
  }, [projectScopeItems])

  const extraServices = useMemo(() => {
    if (!hasScope) return availableServices
    return availableServices.filter((service) => {
      if (
        service.catalogItemId &&
        scopeCatalogIndex.ids.has(service.catalogItemId)
      ) {
        return false
      }
      if (scopeCatalogIndex.ids.has(service.id)) {
        return false
      }
      if (scopeCatalogIndex.names.has(service.name.trim().toLowerCase())) {
        return false
      }
      return true
    })
  }, [hasScope, availableServices, scopeCatalogIndex])

  const alreadyAddedScopeIds = useMemo(() => {
    const ids = new Set<string>()
    for (const item of items) {
      if (item.projectScopeItemId) ids.add(item.projectScopeItemId)
    }
    return ids
  }, [items])

  const alreadyAddedServiceIds = useMemo(() => {
    const ids = new Set<string>()
    for (const item of items) {
      if (item.serviceId) ids.add(item.serviceId)
    }
    return ids
  }, [items])

  const handleSelectScopeItem = async (
    scopeItem: ProjectScopeItemView,
    options: MeasurementScopeSelectOptions
  ) => {
    const ok = await addItemFromScope(scopeItem, options)
    if (ok) {
      setIsItemPickerOpen(false)
    }
  }

  if (isLoadingInitial) {
    return (
      <PageContainer className="max-w-5xl space-y-6 pb-20">
        <Skeleton className="h-14 w-64 rounded-xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </PageContainer>
    )
  }

  return (
    <div className="flex flex-col min-h-full bg-slate-50/60">
      {/* Navegação rápida mobile entre seções */}
      <div className="md:hidden sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-border px-4 py-2 flex items-center gap-1.5 overflow-x-auto flex-nowrap scrollbar-none">
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => scrollToSection(secIdRef)}
          className="shrink-0 min-h-10 rounded-full text-xs font-semibold px-3.5"
        >
          1. Identificação
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => scrollToSection(secItemsRef)}
          className="shrink-0 min-h-10 rounded-full text-xs font-semibold px-3.5"
        >
          2. Itens ({items.length})
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={() => scrollToSection(secCostsRef)}
          className="shrink-0 min-h-10 rounded-full text-xs font-semibold px-3.5"
        >
          3. Despesas
        </Button>
      </div>

      <PageContainer className="flex-1 max-w-5xl space-y-5 md:space-y-6 pb-6">
        <div className="hidden md:flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 border-b border-slate-200 pb-5">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="icon"
              onClick={() => goBack("/medicoes")}
              className="h-9 w-9 text-slate-600 hover:text-slate-900 border-slate-300"
              title="Voltar para a página anterior"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                  {isEditing ? "Editar Medição" : "Nova Medição"}
                </h1>
                {isEditing && (
                  <Badge className="text-[10px] font-bold bg-blue-600 text-white">
                    Modo de Edição
                  </Badge>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isEditing
                  ? "Altere itens, metragens ou salve como rascunho antes de enviar para conferência."
                  : "Lance os serviços e metragens executadas na obra para emissão de relatório e aprovação."}
              </p>
            </div>
          </div>
        </div>

        {isApproved && (
          <div className="flex items-center gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-900 font-medium">
            <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0" />
            <div>
              <p className="font-bold text-amber-950">
                Esta medição já foi aprovada e liquidada!
              </p>
              <p className="text-[11px] text-amber-800">
                Para manter a integridade dos pagamentos e da auditoria
                financeira, medições aprovadas ou quitadas não podem mais sofrer
                alterações.
              </p>
            </div>
          </div>
        )}

        {/* BLOCO 1: Identificação & Vínculo */}
        <Card ref={secIdRef} className="scroll-mt-16 border-slate-200/90 shadow-2xs bg-white">
          <CardHeader className="p-5 pb-3 border-b border-slate-100">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                1
              </span>
              Identificação da Obra & Destinatário
            </CardTitle>
          </CardHeader>
          <CardContent className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-12 gap-4">
              <div className="sm:col-span-8 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">
                  Título da Medição <span className="text-rose-500">*</span>
                </label>
                <Input
                  placeholder="Ex: Instalação Cozinha Ilha & Gourmet - Apto 82"
                  value={title}
                  disabled={isApproved}
                  onChange={(e) => setTitle(e.target.value)}
                  className={`bg-white ${
                    errors.title ? "border-rose-400 focus-visible:ring-rose-400" : ""
                  }`}
                />
                {errors.title && (
                  <p className="text-[11px] text-rose-500 font-medium">
                    {errors.title}
                  </p>
                )}
              </div>

              <div className="sm:col-span-4 space-y-1.5">
                <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                  <Calendar className="h-3.5 w-3.5 text-slate-400" />
                  Data da Execução <span className="text-rose-500">*</span>
                </label>
                <Input
                  type="date"
                  value={date}
                  disabled={isApproved}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-white"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-1">
              <div className="space-y-1.5">
                {requiresProjectSelection ? (
                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                      <FolderKanban className="h-3.5 w-3.5 text-amber-600" />
                      Vincular a qual Projeto?{" "}
                      <span className="text-rose-500">*</span>
                    </label>
                    <Select
                      value={projectId}
                      disabled={isApproved}
                      onChange={(e) => handleSelectProject(e.target.value)}
                      className={`bg-white ${
                        errors.project
                          ? "border-rose-400 focus-visible:ring-rose-400"
                          : ""
                      }`}
                    >
                      <option value="">
                        {availableProjects.length > 0
                          ? "Selecione a obra onde você está alocado..."
                          : "Nenhum projeto ativo encontrado para seu usuário"}
                      </option>
                      {availableProjects.map((proj) => (
                        <option key={proj.id} value={proj.id}>
                          {proj.title}{" "}
                          {proj.clientName ? `(${proj.clientName})` : ""}
                        </option>
                      ))}
                    </Select>
                    {errors.project && (
                      <p className="text-[11px] text-rose-500 font-medium">
                        {errors.project}
                      </p>
                    )}
                    {selectedProject && selectedProject.status !== "active" && (
                      <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                        <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                        <span>
                          Esta obra está{" "}
                          <strong>
                            {selectedProject.status === "planning"
                              ? "Em Planejamento"
                              : selectedProject.status === "paused"
                                ? "Pausada"
                                : selectedProject.status === "completed"
                                  ? "Concluída"
                                  : "Cancelada"}
                          </strong>
                          . Você pode montar e salvar como <strong>Rascunho</strong>, mas o envio oficial só será liberado quando a obra estiver Em Execução.
                        </span>
                      </div>
                    )}
                    {clientName && (
                      <p className="text-[11px] text-slate-500">
                        Cliente da obra:{" "}
                        <strong className="text-slate-700">{clientName}</strong>
                      </p>
                    )}
                  </div>
                ) : (
                  <div className="space-y-3">
                    {availableProjects.length > 0 && (
                      <div className="space-y-1.5">
                        <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                          <FolderKanban className="h-3.5 w-3.5 text-amber-600" />
                          Vincular a um Projeto (Opcional)
                        </label>
                        <Select
                          value={projectId}
                          disabled={isApproved}
                          onChange={(e) => handleSelectProject(e.target.value)}
                          className="bg-white h-9 text-xs"
                        >
                          <option value="">
                            Sem vínculo específico de obra
                          </option>
                          {availableProjects.map((proj) => (
                            <option key={proj.id} value={proj.id}>
                              {proj.title}
                            </option>
                          ))}
                        </Select>
                        {selectedProject && selectedProject.status !== "active" && (
                          <div className="flex items-start gap-2 rounded-lg border border-amber-300 bg-amber-50 p-2.5 text-[11px] text-amber-900">
                            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                            <span>
                              Esta obra está{" "}
                              <strong>
                                {selectedProject.status === "planning"
                                  ? "Em Planejamento"
                                  : selectedProject.status === "paused"
                                    ? "Pausada"
                                    : selectedProject.status === "completed"
                                      ? "Concluída"
                                      : "Cancelada"}
                              </strong>
                              . Você pode salvar como <strong>Rascunho</strong>, mas o envio só será liberado quando o status estiver Em Execução.
                            </span>
                          </div>
                        )}
                      </div>
                    )}

                    <ClientSelector
                      clientId={clientId}
                      clientName={clientName}
                      isTeamContext={isTeamContext}
                      error={errors.client}
                      onSelectClient={(id, name) => {
                        if (isApproved) return
                        setClientId(id)
                        setClientName(name)
                      }}
                      onToggleTeamContext={(val) => {
                        if (isApproved) return
                        setIsTeamContext(val)
                      }}
                    />

                    {canSelectLeader &&
                      isTeamContext &&
                      tenantMembers.length > 0 && (
                        <div className="space-y-1.5">
                          <label className="text-xs font-semibold text-slate-700 flex items-center gap-1.5">
                            <UserCheck className="h-3.5 w-3.5 text-slate-400" />
                            Responsável / Encarregado (Opcional)
                          </label>
                          <Select
                            value={leaderMembershipId}
                            disabled={isApproved}
                            onChange={(e) =>
                              setLeaderMembershipId(e.target.value)
                            }
                            className="bg-white h-9 text-xs"
                          >
                            <option value="">
                              Usar usuário atual / automático
                            </option>
                            {tenantMembers.map((m) => (
                              <option key={m.id} value={m.id}>
                                {m.displayName} (
                                {m.role === "PROJECT_SUPERVISOR"
                                  ? "Encarregado"
                                  : m.role === "MEMBER"
                                    ? "Instalador"
                                    : "Gestor"}
                                )
                              </option>
                            ))}
                          </Select>
                        </div>
                      )}
                  </div>
                )}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* BLOCO 2: Itens da Medição */}
        <Card ref={secItemsRef} className="scroll-mt-16 border-slate-200/90 shadow-2xs bg-white">
          <CardHeader className="p-4 sm:p-5 pb-3 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <CardTitle className="text-sm font-bold text-slate-900 flex items-center gap-2">
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-primary text-primary-foreground text-[10px] font-bold tabular-nums">
                2
              </span>
              Serviços, Materiais & Metragens ({items.length})
            </CardTitle>

            {!isApproved && (
              <div className="grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center w-full sm:w-auto">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => addManualItem("labor")}
                  className="min-h-11 md:min-h-0 md:h-9 w-full sm:w-auto gap-1.5 border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold px-3"
                >
                  <Plus className="h-3.5 w-3.5 text-slate-500" />
                  + Item Manual
                </Button>

                {hasScope && (
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => openItemPicker("extras")}
                    className="min-h-11 md:min-h-0 md:h-9 w-full sm:w-auto gap-1.5 border-dashed border-amber-400 text-amber-900 bg-amber-50/60 hover:bg-amber-100 text-xs font-semibold px-3"
                  >
                    <Plus className="h-3.5 w-3.5 text-amber-600" />
                    Serviço Extra (Fora de Escopo)
                  </Button>
                )}

                <Button
                  type="button"
                  onClick={() => openItemPicker("scope")}
                  className="min-h-11 md:min-h-0 md:h-9 w-full sm:w-auto gap-2 text-xs font-semibold px-3.5 shadow-sm"
                >
                  <Plus className="h-4 w-4" />
                  Adicionar Item {hasScope ? "(Escopo)" : ""}
                </Button>
              </div>
            )}
          </CardHeader>

          <CardContent className="p-5 space-y-3">
            {errors.items && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{errors.items}</span>
              </div>
            )}

            {errors.audit && (
              <div className="rounded-lg bg-rose-50 border border-rose-200 p-3 text-xs text-rose-700 font-medium flex items-center gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                <span>{errors.audit}</span>
              </div>
            )}

            {items.length === 0 ? (
              <div className="rounded-xl border border-dashed border-slate-300 p-8 text-center bg-slate-50/50 space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-600 border border-amber-200 mx-auto">
                  <Ruler className="h-6 w-6" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-800">
                    Nenhum serviço adicionado ainda
                  </h4>
                  <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1">
                    {hasScope
                      ? "Esta obra possui escopo definido. Adicione serviços previstos ou lance serviços extras fora de escopo se necessário."
                      : "Clique em '+ Adicionar Serviço' para selecionar itens do catálogo."}
                  </p>
                </div>
                {!isApproved && (
                  <div className="flex flex-wrap items-center justify-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => openItemPicker("scope")}
                      className="text-xs border-slate-300 text-slate-800 hover:bg-slate-100 gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      {hasScope ? "Adicionar do Escopo" : "Selecionar do Catálogo"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => addManualItem("labor")}
                      className="text-xs border-slate-300 text-slate-700 hover:bg-slate-100 gap-1.5"
                    >
                      <Plus className="h-3.5 w-3.5 text-slate-500" />
                      + Item Manual
                    </Button>
                    {hasScope && (
                      <Button
                        type="button"
                        variant="outline"
                        onClick={() => openItemPicker("extras")}
                        className="text-xs border-dashed border-amber-400 text-amber-900 bg-amber-50/50 hover:bg-amber-100 gap-1.5"
                      >
                        <Plus className="h-3.5 w-3.5 text-amber-600" />
                        Lançar Extra (Fora de Escopo)
                      </Button>
                    )}
                  </div>
                )}
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item, idx) => {
                  if (item.isOutOfScope) {
                    return (
                      <OutOfScopeServiceCard
                        key={item.id}
                        index={idx}
                        item={item}
                        units={units}
                        onUpdate={updateItem}
                        onUpdateAuditField={updateItemAuditField}
                        onRemove={removeItem}
                        isReadOnly={isApproved}
                      />
                    )
                  }

                  const matchedScope = findScopeItem(item)
                  const otherExecuted = matchedScope
                    ? scopeItemExecutions.get(matchedScope.id) || 0
                    : 0

                  return (
                    <ServiceItemRow
                      key={item.id}
                      index={idx}
                      item={item}
                      units={units}
                      scopeItem={matchedScope}
                      otherExecutedInProject={otherExecuted}
                      isPersonalRole={hasPersonalCatalog}
                      onUpdate={updateItem}
                      onUpdateAuditField={updateItemAuditField}
                      onRemove={removeItem}
                      isReadOnly={isApproved}
                    />
                  )
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* BLOCO 3: Custos Operacionais */}
        <div ref={secCostsRef} className="scroll-mt-16">
          <OperationalCostsCard
            costs={operationalCosts}
            onUpdateCost={updateOperationalCost}
          />
        </div>
      </PageContainer>

      {/* BLOCO 4: Barra Fixa de Resumo e Fechamento */}
      {!isApproved ? (
        <SummaryFooter
          servicesTotal={servicesTotal}
          laborTotal={laborTotal}
          materialTotal={materialTotal}
          subcontractTotal={subcontractTotal}
          inScopeTotal={inScopeTotal}
          auditPendingTotal={auditPendingTotal}
          costsTotal={costsTotal}
          grandTotal={grandTotal}
          isSubmitting={isSubmitting}
          canSaveDraft={canSaveDraft}
          canFinalize={canFinalize}
          onSaveDraft={handleSaveDraft}
          onFinalize={handleFinalizeAndShare}
        />
      ) : (
        <div className="sticky bottom-0 z-20 w-full border-t border-slate-200 bg-white/95 backdrop-blur-md px-6 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))] md:pb-4 shadow-lg text-center">
          <p className="text-xs text-slate-600 font-semibold">
            Medição aprovada — Modo somente leitura.
          </p>
        </div>
      )}

      <MeasurementItemPickerModal
        open={isItemPickerOpen}
        onOpenChange={setIsItemPickerOpen}
        initialTab={pickerInitialTab}
        hasPersonalCatalog={hasPersonalCatalog}
        projectScopeItems={projectScopeItems}
        scopeExecutionMap={scopeItemExecutions}
        myCatalogItems={myCatalogItems}
        companyCatalogItems={companyCatalogItems}
        extraServices={extraServices}
        alreadyAddedScopeIds={alreadyAddedScopeIds}
        alreadyAddedServiceIds={alreadyAddedServiceIds}
        isSubmittingImport={isImportingCatalogItem}
        onSelectScopeItem={handleSelectScopeItem}
        onSelectExtraService={(service, isOutOfScope) => {
          if (isOutOfScope) {
            addOutOfScopeItem(service)
          } else {
            addItemFromService(service, false)
          }
          setIsItemPickerOpen(false)
        }}
        onAddManualExtra={(isOutOfScope) => {
          addManualItem("labor", isOutOfScope)
          setIsItemPickerOpen(false)
        }}
      />
    </div>
  )
}

export default NewMeasurementPage
