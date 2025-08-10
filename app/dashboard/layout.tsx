import type React from "react"
import { redirect } from "next/navigation"
import { cookies } from "next/headers"
import { createServerClient } from "@supabase/ssr"
import { AdminLayout } from "@/components/admin-layout"

export const dynamic = "force-dynamic"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const cookieStore = await cookies()

  // Use IDENTICAL Supabase client config as the session API
  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll: () => cookieStore.getAll(),
        setAll: (cookies) => {
          // Allow Supabase to set cookies in the layout too
          cookies.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options)
          })
        },
      },
    },
  )

  try {
    const { data, error } = await supabase.auth.getUser()

    if (error || !data?.user) {
      console.log("Dashboard layout: No user found, redirecting to login")
      redirect("/login")
    }

    console.log("Dashboard layout: User authenticated:", data.user.id)
    return <AdminLayout>{children}</AdminLayout>
  } catch (err) {
    console.log("Dashboard layout: Error checking auth:", err)
    redirect("/login")
  }
}
