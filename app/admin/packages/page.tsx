"use client"

import { Suspense } from "react"
import { DashboardLayout } from "@/components/dashboard-layout"
import AdminPackageManagement from "@/components/admin-package-management"
import { Package } from "lucide-react"

function AdminPackageManagementLoading() {
  return (
    <div className="flex items-center justify-center p-8">
      <div className="text-center">
        <Package className="h-8 w-8 animate-spin mx-auto mb-4" />
        <p>Loading package management...</p>
      </div>
    </div>
  )
}

export default function AdminPackagesPage() {
  return (
    <DashboardLayout>
      <div className="space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Package Management</h1>
          <p className="text-muted-foreground">Build, manage, and monitor packages across all locations</p>
        </div>

        <Suspense fallback={<AdminPackageManagementLoading />}>
          <AdminPackageManagement />
        </Suspense>
      </div>
    </DashboardLayout>
  )
}
