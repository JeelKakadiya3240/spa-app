"use client"

import { ProjectAuditReport } from "@/components/project-audit-report"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { KeyRound } from "lucide-react"

export default function AuditPage() {
  return (
    <main className="container mx-auto px-4 py-8 space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-indigo-600" />
            Authentication & Modals Audit
          </CardTitle>
          <CardDescription>
            Snapshot of system health, dialogs maturity, and actionable remediation plan
          </CardDescription>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            This report is generated from the current codebase. It is read-only and safe to deploy. Use it to coordinate
            fixes and track progress towards production hardening.
          </p>
        </CardContent>
      </Card>

      <ProjectAuditReport />
    </main>
  )
}
