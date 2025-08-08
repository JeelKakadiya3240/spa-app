"use client"

// Client-side example: User-scoped read with anon client + RLS enforcement.
// When to use: dashboard widgets, "My data" views, lists scoped to the signed-in user.
// The anon key is safe for client use; RLS policies enforce who can access what [^2][^3].

import { useEffect, useState } from "react"
import { getSupabaseClient } from "@/lib/supabase"

type ClientPackage = {
  id: string
  package_id: string
  purchase_date: string
  sessions_total: number
  sessions_used: number
  sessions_remaining: number
  is_active: boolean
}

export default function MyPackagesWidget() {
  const [packages, setPackages] = useState<ClientPackage[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const supabase = getSupabaseClient()

    async function load() {
      setLoading(true)
      setError(null)
      // Ensure you have RLS policies like:
      //   policy: user can select rows where client_id = auth.uid()
      const { data, error } = await supabase
        .from("client_packages")
        .select("id, package_id, purchase_date, sessions_total, sessions_used, sessions_remaining, is_active")
        // Optional: let RLS figure it out; including a filter does not harm:
        // .eq("client_id", (await supabase.auth.getUser()).data.user?.id)
        .order("purchase_date", { ascending: false })

      if (error) {
        setError(error.message)
      } else {
        setPackages(data || [])
      }
      setLoading(false)
    }

    load()
  }, [])

  if (loading) return <div>Loading packages...</div>
  if (error) return <div className="text-red-600">{error}</div>

  return (
    <div className="space-y-2">
      <div className="font-medium">My Packages</div>
      {packages.length === 0 ? (
        <div className="text-muted-foreground text-sm">You have no packages.</div>
      ) : (
        <ul className="space-y-1">
          {packages.map((p) => (
            <li key={p.id} className="text-sm">
              Package {p.package_id} — {p.sessions_remaining}/{p.sessions_total} remaining {p.is_active ? "(active)" : "(inactive)"}
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
