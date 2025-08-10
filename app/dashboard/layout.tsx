import type React from "react"
import "server-only"

import { redirect } from "next/navigation"
import { AdminLayout } from "@/components/admin-layout"
import { requireAuth } from "@/lib/server-auth"

// Authoritative server-side guard for all /dashboard pages.
// Uses your existing requireAuth helper and still renders the AdminLayout.
export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  try {
    const user = await requireAuth()
    // Optional hardening: only allow active users to proceed.
    // If your requireAuth already enforces this, you can remove the next lines.
    if ((user as any)?.is_active === false) {
      redirect("/login")
    }
  } catch {
    redirect("/login")
  }

  return <AdminLayout>{children}</AdminLayout>
}
