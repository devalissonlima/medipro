import { ENV } from "@/config/env"

export type SessionSlot =
  | "accessToken"
  | "refreshToken"
  | "activeTenantId"
  | "userProfile"
  | "mfaChallenge"

const ALL_SLOTS: SessionSlot[] = [
  "accessToken",
  "refreshToken",
  "activeTenantId",
  "userProfile",
  "mfaChallenge",
]

const COOKIE_SLOTS: Readonly<Record<SessionSlot, number | null>> = {
  accessToken: 60 * 60, // 1 hora (janela segura para refresh silencioso)
  refreshToken: 60 * 60 * 24 * 7, // 7 dias
  activeTenantId: 60 * 60 * 24 * 30, // 30 dias
  userProfile: null,
  mfaChallenge: null,
}

const memoryCache = new Map<SessionSlot, unknown>()
let cachedCryptoKeyPromise: Promise<CryptoKey | null> | null = null
let hydrationPromise: Promise<void> | null = null

function hashSlotKey(slot: SessionSlot): string {
  const input = `${ENV.storageNamespace}:${slot}:v1`
  let hash = 0x811c9dc5
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i)
    hash = Math.imul(hash, 0x01000193)
  }
  const hex = (hash >>> 0).toString(16).padStart(8, "0")
  return `${ENV.storageNamespace}${hex}`
}

const OBFUSCATED_KEYS: Record<SessionSlot, string> = {
  accessToken: hashSlotKey("accessToken"),
  refreshToken: hashSlotKey("refreshToken"),
  activeTenantId: hashSlotKey("activeTenantId"),
  userProfile: hashSlotKey("userProfile"),
  mfaChallenge: hashSlotKey("mfaChallenge"),
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = ""
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i])
  }
  return btoa(binary)
}

function base64ToBytes(base64: string): Uint8Array {
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return bytes
}

function toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
  const copy = new Uint8Array(bytes.byteLength)
  copy.set(bytes)
  return copy.buffer
}

async function getAesKey(): Promise<CryptoKey | null> {
  if (typeof window === "undefined" || !window.crypto?.subtle) {
    return null
  }
  if (!cachedCryptoKeyPromise) {
    cachedCryptoKeyPromise = (async () => {
      try {
        const encoder = new TextEncoder()
        const rawKey = encoder.encode(ENV.storageEncryptionKey)
        const digest = await window.crypto.subtle.digest("SHA-256", rawKey)
        return await window.crypto.subtle.importKey(
          "raw",
          digest,
          { name: "AES-GCM", length: 256 },
          false,
          ["encrypt", "decrypt"]
        )
      } catch {
        return null
      }
    })()
  }
  return cachedCryptoKeyPromise
}

function fallbackXorCipher(plainBytes: Uint8Array, secretBytes: Uint8Array): Uint8Array {
  const out = new Uint8Array(plainBytes.length)
  for (let i = 0; i < plainBytes.length; i++) {
    out[i] = plainBytes[i] ^ secretBytes[i % secretBytes.length]
  }
  return out
}

async function encryptPayload(value: unknown): Promise<string> {
  const serialized = JSON.stringify(value)
  const encoder = new TextEncoder()
  const data = encoder.encode(serialized)
  const key = await getAesKey()

  if (key && window.crypto?.getRandomValues) {
    const iv = window.crypto.getRandomValues(new Uint8Array(12))
    const encryptedBuffer = await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv: toArrayBuffer(iv) },
      key,
      toArrayBuffer(data)
    )
    const cipherBytes = new Uint8Array(encryptedBuffer)
    return `gcm1.${bytesToBase64(iv)}.${bytesToBase64(cipherBytes)}`
  }

  const secretBytes = encoder.encode(ENV.storageEncryptionKey)
  const xored = fallbackXorCipher(data, secretBytes)
  return `fb1.${bytesToBase64(xored)}`
}

async function decryptPayload<T>(payload: string): Promise<T | null> {
  try {
    const decoder = new TextDecoder()
    if (payload.startsWith("gcm1.")) {
      const parts = payload.split(".")
      if (parts.length !== 3) return null
      const key = await getAesKey()
      if (!key) return null
      const iv = base64ToBytes(parts[1])
      const cipher = base64ToBytes(parts[2])
      const decryptedBuffer = await window.crypto.subtle.decrypt(
        { name: "AES-GCM", iv: toArrayBuffer(iv) },
        key,
        toArrayBuffer(cipher)
      )
      const jsonText = decoder.decode(decryptedBuffer)
      return JSON.parse(jsonText) as T
    }

    if (payload.startsWith("fb1.")) {
      const encoded = payload.slice(4)
      const cipher = base64ToBytes(encoded)
      const secretBytes = new TextEncoder().encode(ENV.storageEncryptionKey)
      const plain = fallbackXorCipher(cipher, secretBytes)
      return JSON.parse(decoder.decode(plain)) as T
    }

    return null
  } catch {
    return null
  }
}

function writeCookie(name: string, value: string, maxAgeSeconds: number): void {
  if (typeof document === "undefined") return
  const isHttps =
    typeof window !== "undefined" && window.location.protocol === "https:"
  const secureFlag = isHttps ? "; Secure" : ""
  document.cookie = `${name}=${encodeURIComponent(value)}; Max-Age=${maxAgeSeconds}; Path=/; SameSite=Strict${secureFlag}`
}

function readCookie(name: string): string | null {
  if (typeof document === "undefined") return null
  const prefix = `${name}=`
  const parts = document.cookie ? document.cookie.split("; ") : []
  for (const part of parts) {
    if (part.startsWith(prefix)) {
      return decodeURIComponent(part.slice(prefix.length))
    }
  }
  return null
}

function deleteCookie(name: string): void {
  if (typeof document === "undefined") return
  const isHttps =
    typeof window !== "undefined" && window.location.protocol === "https:"
  const secureFlag = isHttps ? "; Secure" : ""
  document.cookie = `${name}=; Max-Age=0; Path=/; SameSite=Strict${secureFlag}`
}

export async function hydrateSecureStorage(): Promise<void> {
  if (hydrationPromise) {
    return hydrationPromise
  }

  hydrationPromise = (async () => {
    for (const slot of ALL_SLOTS) {
      const storageKey = OBFUSCATED_KEYS[slot]
      let raw: string | null = null

      try {
        raw = window.localStorage.getItem(storageKey)
      } catch {
        raw = null
      }

      if (!raw && COOKIE_SLOTS[slot] !== null) {
        raw = readCookie(storageKey)
      }

      if (!raw) continue

      const decoded = await decryptPayload<unknown>(raw)
      if (decoded !== null && decoded !== undefined) {
        memoryCache.set(slot, decoded)
        try {
          if (!window.localStorage.getItem(storageKey)) {
            window.localStorage.setItem(storageKey, raw)
          }
        } catch {
          // ignore storage quota errors
        }
      } else {
        removeSessionData(slot)
      }
    }
  })()

  return hydrationPromise
}

export async function setSessionData<T>(slot: SessionSlot, value: T): Promise<void> {
  memoryCache.set(slot, value)
  const storageKey = OBFUSCATED_KEYS[slot]
  const encrypted = await encryptPayload(value)

  try {
    window.localStorage.setItem(storageKey, encrypted)
  } catch {
    // ignore storage quota errors
  }

  const cookieTtl = COOKIE_SLOTS[slot]
  if (cookieTtl !== null) {
    writeCookie(storageKey, encrypted, cookieTtl)
  }
}

export function getSessionData<T>(slot: SessionSlot): T | null {
  if (memoryCache.has(slot)) {
    return (memoryCache.get(slot) as T) ?? null
  }
  return null
}

export function removeSessionData(slot: SessionSlot): void {
  memoryCache.delete(slot)
  const storageKey = OBFUSCATED_KEYS[slot]
  try {
    window.localStorage.removeItem(storageKey)
  } catch {
    // ignore
  }
  if (COOKIE_SLOTS[slot] !== null) {
    deleteCookie(storageKey)
  }
}

export function clearAllSessionData(): void {
  for (const slot of ALL_SLOTS) {
    removeSessionData(slot)
  }
  hydrationPromise = Promise.resolve()
}
