import { useEffect, useRef } from "react"
import { useQueryClient } from "@tanstack/react-query"
import { useShallow } from "zustand/react/shallow"
import { ENV } from "@/config/env"
import { toast } from "@/components/ui/use-toast"
import {
  applyRealtimeCrudEvent,
  CircularIdBuffer,
  realtimeConnectionManager,
} from "@/lib/realtime"
import { useAuthStore } from "@/stores/authStore"
import type { NotificationType } from "@/types/realtime"

const DEDUP_BUFFER_CAPACITY = 100

type ToastVariant = "info" | "success" | "warning" | "destructive"

function mapNotificationVariant(type: NotificationType): ToastVariant {
  switch (type) {
    case "success":
      return "success"
    case "warning":
      return "warning"
    case "alert":
      return "destructive"
    case "info":
    default:
      return "info"
  }
}

export function useRealtimeSync(): void {
  const queryClient = useQueryClient()
  const {
    isAuthenticated,
    activeTenantId,
    accessToken,
    user,
    syncUserPatch,
    refreshWorkspaces,
  } = useAuthStore(
    useShallow((state) => ({
      isAuthenticated: state.isAuthenticated,
      activeTenantId: state.activeTenantId,
      accessToken: state.accessToken,
      user: state.user,
      syncUserPatch: state.syncUserPatch,
      refreshWorkspaces: state.refreshWorkspaces,
    }))
  )

  const hasAccessToken = Boolean(accessToken)
  const userId = user?.id ?? null

  const contextRef = useRef({
    activeTenantId,
    user,
    syncUserPatch,
    refreshWorkspaces,
  })

  useEffect(() => {
    contextRef.current = {
      activeTenantId,
      user,
      syncUserPatch,
      refreshWorkspaces,
    }
  })

  const processedCrudEventIdsRef = useRef(
    new CircularIdBuffer(DEDUP_BUFFER_CAPACITY)
  )
  const processedNotificationIdsRef = useRef(
    new CircularIdBuffer(DEDUP_BUFFER_CAPACITY)
  )
  const recentFullSnapshotsRef = useRef(
    new CircularIdBuffer(DEDUP_BUFFER_CAPACITY)
  )
  const lastScopeKeyRef = useRef<string | null>(null)

  useEffect(() => {
    const scopeKey =
      isAuthenticated && activeTenantId && userId
        ? `${activeTenantId}:${userId}`
        : null

    if (lastScopeKeyRef.current !== scopeKey) {
      lastScopeKeyRef.current = scopeKey
      processedCrudEventIdsRef.current.clear()
      processedNotificationIdsRef.current.clear()
      recentFullSnapshotsRef.current.clear()
    }
  }, [isAuthenticated, activeTenantId, userId])

  useEffect(() => {
    if (
      !isAuthenticated ||
      !activeTenantId ||
      !userId ||
      !hasAccessToken ||
      !ENV.realtimeHubUrl
    ) {
      return
    }

    const sessionTenantId = activeTenantId

    const unsubscribeCrud = realtimeConnectionManager.onCrudEvent((event) => {
      if (
        !event?.eventId ||
        !processedCrudEventIdsRef.current.add(event.eventId)
      ) {
        return
      }

      const currentContext = contextRef.current
      if (
        !currentContext.activeTenantId ||
        currentContext.activeTenantId !== sessionTenantId
      ) {
        return
      }

      applyRealtimeCrudEvent(
        {
          queryClient,
          activeTenantId: currentContext.activeTenantId,
          user: currentContext.user,
          recentFullSnapshots: recentFullSnapshotsRef.current,
          syncUserPatch: currentContext.syncUserPatch,
          refreshWorkspaces: currentContext.refreshWorkspaces,
        },
        event
      )
    })

    const unsubscribeNotification = realtimeConnectionManager.onNotification(
      (notification) => {
        if (
          !notification?.id ||
          !processedNotificationIdsRef.current.add(notification.id)
        ) {
          return
        }

        const currentTenantId = contextRef.current.activeTenantId
        if (notification.tenantId && notification.tenantId !== currentTenantId) {
          return
        }

        toast({
          title: notification.title,
          description: notification.message,
          variant: mapNotificationVariant(notification.type),
        })

        void queryClient.invalidateQueries({
          queryKey: ["tenancy", sessionTenantId, "activity-events"],
          refetchType: "active",
        })
      }
    )

    const unsubscribeReconnected = realtimeConnectionManager.onReconnected(
      () => {
        void queryClient.invalidateQueries({ refetchType: "active" })
      }
    )

    realtimeConnectionManager.connect({
      tenantId: sessionTenantId,
      userId,
    })

    return () => {
      unsubscribeCrud()
      unsubscribeNotification()
      unsubscribeReconnected()
      realtimeConnectionManager.release()
    }
  }, [isAuthenticated, activeTenantId, userId, hasAccessToken, queryClient])
}
