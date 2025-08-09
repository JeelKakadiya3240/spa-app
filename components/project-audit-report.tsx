"use client"

import { useMemo } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion"
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  CheckCircle,
  AlertTriangle,
  ShieldAlert,
  Database,
  Activity,
  Wrench,
  FileWarning,
  ListChecks,
} from "lucide-react"

type Stage =
  | 0 // Not wired
  | 1 // UI only
  | 2 // Client-side data, basic happy-path
  | 3 // Server + API routes, error handling
  | 4 // RLS-safe + observability
  | 5 // Production hardened

type ModalAudit = {
  name: string
  file: string
  purpose: string
  stage: Stage
  lifecycle: string[]
  dataDependencies: string[]
  usesServiceRole?: boolean
  notes?: string[]
  risks?: string[]
}

const stageMeta: Record<Stage, { label: string; color: string; desc: string }> = {
  0: { label: "0 · Not wired", color: "bg-gray-200 text-gray-700", desc: "Component not connected to data/actions" },
  1: { label: "1 · UI only", color: "bg-gray-100 text-gray-700", desc: "UI shell, no data or actions" },
  2: { label: "2 · Client + happy-path", color: "bg-blue-100 text-blue-800", desc: "Client data, limited validation" },
  3: { label: "3 · Server-backed", color: "bg-indigo-100 text-indigo-800", desc: "Route handlers/actions + errors" },
  4: { label: "4 · RLS-safe", color: "bg-green-100 text-green-800", desc: "RLS-safe, authz, logs, retries" },
  5: { label: "5 · Prod hardened", color: "bg-emerald-200 text-emerald-900", desc: "Telemetry, tests, rollback" },
}

function StageBadge({ stage }: { stage: Stage }) {
  const meta = stageMeta[stage]
  return <Badge className={meta.color}>{meta.label}</Badge>
}

export function ProjectAuditReport() {
  // Catalog of dialogs/modals observed in the codebase
  const modals: ModalAudit[] = useMemo(
    () => [
      {
        name: "BulkActionsDialog",
        file: "components/bulk-actions-dialog.tsx",
        purpose: "Bulk actions on selected users (assign to location, activate/deactivate)",
        stage: 2,
        lifecycle: ["open/close via props", "async handleExecute()", "local isLoading state"],
        dataDependencies: ["onAction callback (parent-provided)", "locations list (prop)"],
        notes: [
          "Executes via parent handler; assumes parent enforces authz.",
          "Good UI validation for selected action + location.",
        ],
        risks: ["No explicit error UI on onAction failure beyond console/logs."],
      },
      {
        name: "LocationSelectorModal",
        file: "components/location-selector-modal.tsx",
        purpose: "Staff picks current working location",
        stage: 2,
        lifecycle: ["open locked modal", "setCurrentLocation()", "onLocationSelected callback"],
        dataDependencies: ["locations (prop)", "lib/user.setCurrentLocation"],
        notes: ["Currently setCurrentLocation returns success without persistence."],
        risks: ["No server persistence; should update user_profiles.current_location_id on server."],
      },
      {
        name: "UserActivityDialog",
        file: "components/user-activity-dialog.tsx",
        purpose: "Show recent user activity with icons, timestamps, and metadata",
        stage: 3,
        lifecycle: ["open triggers loadActivity()", "loading state", "renders list/empty"],
        dataDependencies: ["lib/admin.getUserActivity()"],
        notes: ["Good empty/loading states; badges for types."],
        risks: ["Depends on admin API; ensure RLS-safe server route returns filtered activity."],
      },
      {
        name: "UserLocationStatsDialog",
        file: "components/user-location-stats-dialog.tsx",
        purpose: "Location usage stats and activity breakdown for a user",
        stage: 3,
        lifecycle: ["open triggers loadStats()", "loading state", "summary + breakdown"],
        dataDependencies: ["lib/admin.getUserLocationStats()"],
        risks: ["Ensure aggregation queries are server-side; avoid client-side heavy joins under RLS."],
      },
      {
        name: "ComprehensiveStaffDialog",
        file: "components/comprehensive-staff-dialog.tsx",
        purpose: "All-in-one staff management (create, update, assign, analytics)",
        stage: 3,
        lifecycle: [
          "open triggers loadData() -> getUsersWithLocations() + getAllLocations()",
          "create/edit dialogs",
          "location assignment",
        ],
        dataDependencies: [
          "lib/user.getUsersWithLocations",
          "lib/user.getAllLocations",
          "lib/user.createUser / updateUser / deleteUser",
          "lib/user.assignUserToLocation / removeUserFromLocation",
        ],
        notes: [
          "Rich UI and flows; uses client fetch to /api/users with Authorization header.",
          "Good toast feedback on operations.",
        ],
        risks: [
          "Ensure /api/users route handlers perform authz and use service role on server.",
          "Soft-delete behavior for users is implemented (deactivate). Review audit logging.",
        ],
      },
      {
        name: "LocationStaffDialog",
        file: "components/location-staff-dialog.tsx",
        purpose: "Assign/remove staff from a specific location",
        stage: 2,
        lifecycle: ["loadCurrentStaff + loadAvailableUsers", "assign/remove handlers", "create-new-user flow"],
        dataDependencies: [
          "createClient() (client-side direct Supabase)",
          "user_location_assignments",
          "user_profiles",
        ],
        risks: [
          "Direct client-side writes to tables rely on RLS; move to server actions/route handlers with service role for admin flows.",
          "No retry/backoff; toast error only.",
        ],
      },
      {
        name: "LocationManagementDialog",
        file: "components/location-management-dialog.tsx",
        purpose: "Location overview, staff, treatments, hours, copy settings",
        stage: 3,
        lifecycle: [
          "open loads parallel data (treatments, staff, hours, history)",
          "edit overview & hours",
          "add/remove treatments & save updates",
          "copy treatment settings",
        ],
        dataDependencies: [
          "lib/locations.* (updateLocation, updateLocationTreatments, copyTreatmentsBetweenLocations, etc.)",
          "supabase.from('location_operating_hours') direct (client-side)",
        ],
        risks: [
          "Mixed client direct Supabase access and library calls; standardize to server routes.",
          "Ensure price history writes are audited server-side.",
        ],
      },
      {
        name: "RoomEquipmentManager (AlertDialog)",
        file: "components/room-equipment-manager.tsx",
        purpose: "Manage room equipment add/remove",
        stage: 3,
        lifecycle: [
          "fetch /api/equipment + /api/rooms/[id]/equipment",
          "add/remove equipment via fetch",
          "confirm delete",
        ],
        dataDependencies: ["/api/rooms/[roomId]/equipment route handlers"],
        notes: ["Good server-backed approach; client calls stabilized via REST routes."],
      },
      {
        name: "TreatmentAddonManager",
        file: "components/treatment-addon-manager.tsx",
        purpose: "Create/edit/delete add-ons and assign to treatments",
        stage: 3,
        lifecycle: [
          "loadAddons()/loadTreatments() via /api/treatment-addons and /api/treatments",
          "create/edit/delete add-ons",
          "assignments PUT /api/treatment-addons/[id]/assignments",
        ],
        dataDependencies: [
          "/api/treatment-addons",
          "/api/treatment-addons/[id]",
          "/api/treatment-addons/[id]/assignments",
          "/api/treatments",
        ],
        risks: [
          "Some fallback mock treatments still present in error branches; ensure all paths use DB only (project rule).",
          "Confirm soft-delete is used consistently when deleting add-ons.",
        ],
      },
      {
        name: "PackageManagement (multiple Dialogs)",
        file: "components/package-management.tsx",
        purpose: "Create/edit packages, manage locations, validate per-location dependencies",
        stage: 3,
        lifecycle: [
          "load packages/treatments/locations",
          "create/update/delete",
          "validate & assign to locations",
          "location dialog with Switch toggles",
        ],
        dataDependencies: [
          "lib/packages.*",
          "lib/treatments.getTreatments",
          "lib/locations.getAllLocations",
          "validatePackageForLocation",
        ],
        risks: [
          "calculatePackageValue placeholder logic needs real valuation based on treatment prices.",
          "Ensure location assignment validations are computed server-side.",
        ],
      },
      {
        name: "PackageRenewalSystem (Manual Renewal Dialog)",
        file: "components/package-renewal-system.tsx",
        purpose: "Renew expiring packages (manual/auto), display history",
        stage: 3,
        lifecycle: ["load renewalHistory + alerts + packages", "manual dialog renew", "auto renew"],
        dataDependencies: [
          "lib/analytics.* (autoRenewPackage, getExpirationAlerts, getRenewalHistory)",
          "lib/packages.getPackages",
        ],
        risks: ["Price calculation/discounts happen client-side; validate and persist on server with audit trail."],
      },
      {
        name: "ComprehensivePackageManagement (Create/Edit via Dialog)",
        file: "components/comprehensive-package-management.tsx",
        purpose: "Administer package sessions (create/use/delete), view performance",
        stage: 3,
        lifecycle: ["load sessions/expiring/performance", "create session dialog", "use/delete session actions"],
        dataDependencies: ["lib/comprehensive-packages.*", "lib/api.getAllClients", "lib/packages.getPackages"],
      },
      {
        name: "ProductCategoriesManagement (Dialog)",
        file: "components/products/product-categories-management.tsx",
        purpose: "Create/edit/toggle categories",
        stage: 2,
        lifecycle: [
          "load categories via getProductCategories()",
          "create with createProductCategory()",
          "toggle/delete locally",
        ],
        dataDependencies: ["lib/products.getProductCategories / createProductCategory"],
        risks: [
          "Toggle and delete are optimistic in UI with TODOs; needs server routes and persistence.",
          "Replace any placeholder console logs with real API calls.",
        ],
      },
    ],
    [],
  )

  const summary = useMemo(() => {
    const totals = {
      count: modals.length,
      byStage: new Map<Stage, number>(),
    }
    modals.forEach((m) => {
      totals.byStage.set(m.stage, (totals.byStage.get(m.stage) || 0) + 1)
    })
    return totals
  }, [modals])

  const keyFindings = [
    {
      icon: <AlertTriangle className="h-4 w-4 text-red-600" />,
      title: "RLS recursion detected (Postgres 42P17) on user_profiles",
      detail:
        "Authentication failures stem from a recursive RLS policy chain on user_profiles. Although a script was applied, the error persists. This indicates either cached/overlapping policies or another dependent policy referencing user_profiles indirectly (e.g., via a function that queries the same table).",
      actions: [
        "List policies on user_profiles; drop/disable all non-essential policies temporarily.",
        "Recreate minimal SELECT policy for authenticated users by id, avoiding any function or view that queries user_profiles again.",
        "Verify via a service-role route handler to confirm policy behavior with a real user session.",
      ],
    },
    {
      icon: <FileWarning className="h-4 w-4 text-orange-600" />,
      title: "Client-side direct Supabase writes in admin flows",
      detail:
        "Several modals perform writes directly from the client (e.g., LocationStaffDialog, parts of LocationManagementDialog). These should be moved behind server route handlers or server actions that use service role and enforce authorization.",
      actions: [
        "Create server route handlers for write paths (assign/remove, add/remove treatment, update hours).",
        "Use createServiceRoleClient on the server to perform writes; return sanitized results to client.",
      ],
    },
    {
      icon: <ShieldAlert className="h-4 w-4 text-amber-600" />,
      title: "Soft-delete is used but not uniformly enforced",
      detail:
        "Users and add-ons show soft-delete patterns, but some UI allows hard delete semantics or lacks consistent audit logging.",
      actions: [
        "Ensure all deletes become soft deletes with consistent updated_at/deactivated_at fields.",
        "Add audit events for all admin actions.",
      ],
    },
    {
      icon: <Wrench className="h-4 w-4 text-blue-600" />,
      title: "Normalization and validation fixes applied for toLowerCase()",
      detail:
        "Email normalization was guarded across auth/client-auth. Continue to ensure all form handlers validate and normalize inputs before server calls.",
      actions: ["Add server-side validation mirrors (zod) in route handlers."],
    },
  ]

  const nextSteps = [
    {
      category: "RLS & Auth",
      items: [
        "Temporarily disable all user_profiles policies; add one minimal SELECT policy (auth.uid() = id).",
        "Add a /api/auth/profile route using service role to fetch both session user and profile; verify with and without RLS.",
        "Add observability: log policy hit/miss and row counts on profile fetch.",
      ],
    },
    {
      category: "Serverize Admin Writes",
      items: [
        "Move LocationStaffDialog writes to /api/locations/[id]/staff route handlers.",
        "Move location_operating_hours upsert to server route; forbid client direct writes.",
        "Harden package validation & assignment on server; return explicit validation details.",
      ],
    },
    {
      category: "Data Integrity",
      items: [
        "Replace remaining fallback/mock flows (e.g., TreatmentAddonManager fallback treatments).",
        "Implement calculatePackageValue with real treatment pricing from DB.",
        "Add transaction boundaries for multi-step operations (renewals, copy treatments).",
      ],
    },
    {
      category: "UX & Telemetry",
      items: [
        "Standardize toast + inline error areas across dialogs.",
        "Emit admin_action events for auditing (user_id, action, entity, before/after).",
        "Add loading skeletons where missing; debounce search inputs.",
      ],
    },
  ]

  return (
    <div className="space-y-8">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Activity className="h-5 w-5 text-purple-600" />
            Project Audit Overview
          </CardTitle>
          <CardDescription>Read-only report compiled from the current codebase</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <div className="p-4 border rounded-lg">
              <div className="text-sm text-muted-foreground">Modals cataloged</div>
              <div className="text-2xl font-semibold">{summary.count}</div>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="text-sm text-muted-foreground">Highest maturity</div>
              <div className="text-2xl font-semibold">Stage 3</div>
              <div className="text-xs text-muted-foreground">Server-backed with error handling</div>
            </div>
            <div className="p-4 border rounded-lg">
              <div className="text-sm text-muted-foreground">RLS status</div>
              <div className="flex items-center gap-2">
                <ShieldAlert className="h-5 w-5 text-amber-600" />
                <span className="font-medium">Needs fix (recursive policy)</span>
              </div>
            </div>
          </div>

          <Separator />

          <div className="space-y-3">
            <h3 className="font-semibold flex items-center gap-2">
              <Database className="h-4 w-4 text-blue-600" />
              Authentication & RLS Observations
            </h3>
            <Alert>
              <AlertDescription className="space-y-2">
                <div className="font-medium">Primary blocker</div>
                <div className="text-sm">
                  Profile lookup failing with Postgres error 42P17 (infinite recursion in policy for relation
                  user_profiles). This must be resolved to restore sign-in and any profile-scoped data.
                </div>
              </AlertDescription>
            </Alert>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ListChecks className="h-5 w-5 text-green-600" />
            Key Findings & Actions
          </CardTitle>
          <CardDescription>Immediate issues and recommended remediations</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <Accordion type="multiple" className="w-full">
            {keyFindings.map((f, idx) => (
              <AccordionItem key={idx} value={`finding-${idx}`}>
                <AccordionTrigger className="text-left">
                  <div className="flex items-center gap-2">
                    {f.icon}
                    <span>{f.title}</span>
                  </div>
                </AccordionTrigger>
                <AccordionContent>
                  <div className="space-y-2">
                    <div className="text-sm">{f.detail}</div>
                    <ul className="list-disc pl-5 text-sm">
                      {f.actions.map((a, i) => (
                        <li key={i}>{a}</li>
                      ))}
                    </ul>
                  </div>
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Modal/Dialogue Catalog</CardTitle>
          <CardDescription>Each item shows maturity stage, lifecycle, data dependencies, and risks</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Modal</TableHead>
                  <TableHead className="hidden md:table-cell">Purpose</TableHead>
                  <TableHead>Stage</TableHead>
                  <TableHead className="hidden lg:table-cell">Lifecycle</TableHead>
                  <TableHead className="hidden xl:table-cell">Data Dependencies</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {modals.map((m) => (
                  <TableRow key={m.name}>
                    <TableCell>
                      <div className="flex flex-col">
                        <div className="font-medium">{m.name}</div>
                        <div className="text-xs text-muted-foreground">{m.file}</div>
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">{m.purpose}</TableCell>
                    <TableCell>
                      <StageBadge stage={m.stage} />
                    </TableCell>
                    <TableCell className="hidden lg:table-cell">
                      <ul className="list-disc pl-4 text-xs space-y-1">
                        {m.lifecycle.map((l) => (
                          <li key={l}>{l}</li>
                        ))}
                      </ul>
                    </TableCell>
                    <TableCell className="hidden xl:table-cell">
                      <ul className="list-disc pl-4 text-xs space-y-1">
                        {m.dataDependencies.map((d) => (
                          <li key={d}>{d}</li>
                        ))}
                      </ul>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          <div className="mt-6">
            <Accordion type="multiple" className="w-full">
              {modals.map((m) => (
                <AccordionItem key={m.name} value={m.name}>
                  <AccordionTrigger>
                    <div className="flex items-center gap-2">
                      <span className="font-medium">{m.name}</span>
                      <StageBadge stage={m.stage} />
                    </div>
                  </AccordionTrigger>
                  <AccordionContent>
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="space-y-2">
                        <div className="text-sm text-muted-foreground">Purpose</div>
                        <div className="text-sm">{m.purpose}</div>
                        <div className="text-sm text-muted-foreground mt-3">Lifecycle</div>
                        <ul className="list-disc pl-5 text-sm">
                          {m.lifecycle.map((l) => (
                            <li key={l}>{l}</li>
                          ))}
                        </ul>
                      </div>
                      <div className="space-y-2">
                        <div className="text-sm text-muted-foreground">Data dependencies</div>
                        <ul className="list-disc pl-5 text-sm">
                          {m.dataDependencies.map((d) => (
                            <li key={d}>{d}</li>
                          ))}
                        </ul>
                        {m.risks && m.risks.length > 0 && (
                          <div className="mt-3">
                            <div className="text-sm text-muted-foreground mb-1">Risks</div>
                            <ul className="list-disc pl-5 text-sm text-red-700">
                              {m.risks.map((r) => (
                                <li key={r}>{r}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                        {m.notes && m.notes.length > 0 && (
                          <div className="mt-3">
                            <div className="text-sm text-muted-foreground mb-1">Notes</div>
                            <ul className="list-disc pl-5 text-sm">
                              {m.notes.map((n) => (
                                <li key={n}>{n}</li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle className="h-5 w-5 text-emerald-600" />
            Recommended Next Steps
          </CardTitle>
          <CardDescription>Prioritized checklist to reach Stage 4 (RLS-safe) and Stage 5 (hardened)</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {nextSteps.map((group) => (
            <div key={group.category} className="space-y-2">
              <div className="font-semibold">{group.category}</div>
              <ul className="list-disc pl-5 text-sm">
                {group.items.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
          ))}
          <Separator />
          <div className="text-xs text-muted-foreground">
            Stage definitions: 0 Not wired · 1 UI only · 2 Client + happy-path · 3 Server-backed · 4 RLS-safe · 5
            Production hardened
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
