import { ENV } from "@/config/env"

const ENVELOPE_PREFIX = "enc:v1:"
const NONCE_BYTES = 12

let cachedCryptoKey: Promise<CryptoKey> | null = null
let cachedKeyMaterial = ""

export function isPayloadEncryptionEnabled(): boolean {
  return Boolean(
    ENV.payloadEncryptionKey &&
      typeof window !== "undefined" &&
      window.crypto?.subtle
  )
}

function toBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000
  const chunks: string[] = []
  for (let i = 0; i < bytes.length; i += chunkSize) {
    chunks.push(String.fromCharCode(...bytes.subarray(i, i + chunkSize)))
  }
  return btoa(chunks.join(""))
}

async function getAesGcmKey(): Promise<CryptoKey> {
  const secret = ENV.payloadEncryptionKey
  if (!secret) {
    throw new Error("Chave de criptografia em trânsito não configurada.")
  }

  if (cachedCryptoKey && cachedKeyMaterial === secret) {
    return cachedCryptoKey
  }

  cachedKeyMaterial = secret
  cachedCryptoKey = (async () => {
    const rawHash = await window.crypto.subtle.digest(
      "SHA-256",
      new TextEncoder().encode(secret)
    )
    return window.crypto.subtle.importKey(
      "raw",
      rawHash,
      { name: "AES-GCM" },
      false,
      ["encrypt"]
    )
  })()

  return cachedCryptoKey
}

export async function encryptJsonPayload(
  payload: unknown
): Promise<{ data: string }> {
  const key = await getAesGcmKey()
  const iv = window.crypto.getRandomValues(new Uint8Array(NONCE_BYTES))
  const plaintext = new TextEncoder().encode(JSON.stringify(payload))

  const cipherWithTag = new Uint8Array(
    await window.crypto.subtle.encrypt(
      { name: "AES-GCM", iv },
      key,
      plaintext
    )
  )

  const combined = new Uint8Array(iv.length + cipherWithTag.length)
  combined.set(iv, 0)
  combined.set(cipherWithTag, iv.length)

  return {
    data: `${ENVELOPE_PREFIX}${toBase64(combined)}`,
  }
}
