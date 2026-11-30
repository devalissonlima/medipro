export const REALTIME_HUB_PATH = "/hubs/main" as const

function trimTrailingSlash(url: string): string {
  return url.replace(/\/+$/, "")
}

const realtimeUrl = trimTrailingSlash(import.meta.env.VITE_REALTIME_URL || "")

export const ENV = {
  env: import.meta.env.VITE_ENV || "development",
  mediproApiUrl: trimTrailingSlash(import.meta.env.VITE_MEDIPRO_API_URL || ""),
  authApiUrl: trimTrailingSlash(import.meta.env.VITE_AUTH_API_URL || ""),
  authAppCode: import.meta.env.VITE_AUTH_APP_CODE || "medipro-api",
  realtimeUrl,
  realtimeHubUrl: realtimeUrl ? `${realtimeUrl}${REALTIME_HUB_PATH}` : "",
  storageEncryptionKey:
    import.meta.env.VITE_STORAGE_ENCRYPTION_KEY || "medipro-fallback-dev-key",
  storageNamespace: import.meta.env.VITE_STORAGE_NAMESPACE || "mp_sec_",
  payloadEncryptionKey: import.meta.env.VITE_PAYLOAD_ENCRYPTION_KEY || "",
} as const
