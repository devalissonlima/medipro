/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_ENV?: string
  readonly VITE_MEDIPRO_API_URL?: string
  readonly VITE_AUTH_API_URL?: string
  readonly VITE_AUTH_APP_CODE?: string
  readonly VITE_REALTIME_URL?: string
  readonly VITE_STORAGE_ENCRYPTION_KEY?: string
  readonly VITE_STORAGE_NAMESPACE?: string
  readonly VITE_PAYLOAD_ENCRYPTION_KEY?: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
