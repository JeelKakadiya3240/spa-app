import type React from "react"
import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"
import { AdminLayout } from "@/components/admin-layout"
import { redirect } from "next/navigation"

export const dynamic = "force-dynamic"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => {
              cookieStore.set(name, value, options)
            })
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    },
  )

  try {
    const { data, error } = await supabase.auth.getUser()

    console.log("Dashboard layout: Auth check result:", {
      hasUser: !!data?.user,
      userId: data?.user?.id,
      error: error?.message,
      cookieCount: cookieStore.getAll().filter((c) => c.name.startsWith("sb-")).length,
    })

    if (error || !data?.user) {
      console.log("Dashboard layout: No user found, redirecting to login")
      redirect("/login")
    }

    console.log("Dashboard layout: User authenticated:", data.user.id)
    return <AdminLayout>{children}</AdminLayout>
  } catch (err) {
    console.log("Dashboard layout: Caught error:", err)
    redirect("/login")
  }
}
