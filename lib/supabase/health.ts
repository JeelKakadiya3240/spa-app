import { createClient, type SupabaseClient } from "@supabase/supabase-js"

type EnvChecks = {
  url?: string
  anonKey?: string
  serviceRoleKey?: string
}

export type EnvValidation = {
  isValid: boolean
  missing: string[]
  present: string[]
  values: EnvChecks
}

export type ConnectionTest =
  | {
      success: true
      details: {
        type: "ROW_SELECT_OK" | "STORAGE_OK"
        rows?: number
        note?: string
      }
      error?: undefined
    }
  | {
      success: false
      error: string
      details: {
        type: "ENV_MISSING" | "INVALID_ENV" | "TABLE_MISSING" | "AUTH_ERROR" | "CONNECTION_ERROR" | "UNKNOWN"
        note?: string
      }
    }

export function isValidSupabaseUrl(url?: string): boolean {
  if (!url) return false
  try {
    const u = new URL(url)
    return u.protocol === "https:" && u.hostname.includes("supabase.co")
  } catch {
    return false
  }
}

export function isValidSupabaseKey(key?: string): boolean {
  return !!(key && key.length > 20 && key.includes("."))
}

export function validateEnvironment(): EnvValidation {
  const url = (process.env.NEXT_PUBLIC_SUPABASE_URL || "").trim()
  const anonKey = (process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "").trim()
  const serviceRoleKey = (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim()

  const present: string[] = []
  const missing: string[] = []

  if (url) present.push("NEXT_PUBLIC_SUPABASE_URL")
  else missing.push("NEXT_PUBLIC_SUPABASE_URL")

  if (anonKey) present.push("NEXT_PUBLIC_SUPABASE_ANON_KEY")
  else missing.push("NEXT_PUBLIC_SUPABASE_ANON_KEY")

  if (serviceRoleKey) present.push("SUPABASE_SERVICE_ROLE_KEY")

  const formatOk = isValidSupabaseUrl(url) && isValidSupabaseKey(anonKey)
  const isValid = missing.length === 0 && formatOk

  return {
    isValid,
    missing,
    present,
    values: { url, anonKey, serviceRoleKey },
  }
}

function createServiceClient(env: EnvChecks): SupabaseClient | null {
  if (!env.url || !(env.serviceRoleKey || env.anonKey)) return null
  const key = env.serviceRoleKey || env.anonKey!
  return createClient(env.url, key, { auth: { persistSession: false } })
}

export async function testDatabaseConnection(): Promise<ConnectionTest> {
  const env = validateEnvironment()
  if (!env.values.url || !env.values.anonKey) {
    return {
      success: false,
      error: "Missing Supabase URL or ANON key",
      details: { type: "ENV_MISSING" },
    }
  }
  if (!env.isValid) {
    return {
      success: false,
      error: "Invalid Supabase environment configuration",
      details: { type: "INVALID_ENV" },
    }
  }

  const client = createServiceClient(env.values)
  if (!client) {
    return { success: false, error: "Failed to create Supabase client", details: { type: "CONNECTION_ERROR" } }
  }

  try {
    const { data, error } = await client.from("user_profiles").select("id").limit(1)
    if (!error) {
      return { success: true, details: { type: "ROW_SELECT_OK", rows: data?.length || 0 } }
    }

    if (String(error.message).toLowerCase().includes("does not exist")) {
      const { data: buckets, error: storageError } = await client.storage.listBuckets()
      if (!storageError) {
        return { success: true, details: { type: "STORAGE_OK", note: `Buckets: ${buckets?.length ?? 0}` } }
      }
      return {
        success: false,
        error: storageError.message || "Storage check failed",
        details: { type: "CONNECTION_ERROR" },
      }
    }

    return { success: false, error: error.message || "Query failed", details: { type: "UNKNOWN" } }
  } catch (e) {
    return {
      success: false,
      error: e instanceof Error ? e.message : "Unknown error",
      details: { type: "CONNECTION_ERROR" },
    }
  }
}
