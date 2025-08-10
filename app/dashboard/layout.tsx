import type React from "react"
import "server-only"

import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"
import { AdminLayout } from "@/components/admin-layout"

/**
 * Authoritative guard for the dashboard segment:
 * - Always dynamic so a hard refresh re-checks auth.
 * - Reads session from HttpOnly cookies.
 * - Redirects to /login when no valid session. [^3][^4]
 */
export const dynamic = "force-dynamic"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        // Read-only in RSC; Middleware handles refresh/set.
        getAll: () => cookieStore.getAll(),
        setAll: () => {},
      },
    },
  )

  const { data, error } = await supabase.auth.getUser()
  if (error || !data?.user) {
    redirect("/login")
  }

  // Optional: enforce active profile or roles here via a SELECT if needed.

  return <AdminLayout>{children}</AdminLayout>
}
