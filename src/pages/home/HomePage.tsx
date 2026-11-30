import React from "react"
import { PageContainer } from "@/components/shared/PageContainer"
import { useHomeOverview } from "./hooks/useHomeOverview"
import { ActivityTimeline24h } from "./components/ActivityTimeline24h"
import { DailyPulseCards } from "./components/DailyPulseCards"
import { QuickShortcuts } from "./components/QuickShortcuts"
import { RecentAccessSection } from "./components/RecentAccessSection"
import { WelcomeHeader } from "./components/WelcomeHeader"

export const HomePage: React.FC = () => {
  const {
    greeting,
    formattedDate,
    contextualSubtitle,
    totalPendingCount,
    dailyPulse,
    events,
    activeTab,
    tabCounts,
    setActiveTab,
    canViewActivityEvents,
    isLoadingMeasurements,
    isLoadingEvents,
  } = useHomeOverview()

  return (
    <PageContainer>
      <div className="space-y-6">
        <WelcomeHeader
          greeting={greeting}
          formattedDate={formattedDate}
          contextualSubtitle={contextualSubtitle}
          pendingCount={totalPendingCount}
        />

        <QuickShortcuts pendingCount={totalPendingCount} />

        <RecentAccessSection />

        <DailyPulseCards
          summary={dailyPulse}
          isLoading={isLoadingMeasurements}
        />

        {canViewActivityEvents && (
          <ActivityTimeline24h
            events={events}
            activeTab={activeTab}
            tabCounts={tabCounts}
            onTabChange={setActiveTab}
            isLoading={isLoadingEvents}
          />
        )}
      </div>
    </PageContainer>
  )
}

export default HomePage
