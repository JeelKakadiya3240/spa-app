"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { cn } from "@/lib/utils"
import { CheckCircle2, AlertOctagon, Info, Loader2 } from "lucide-react"

export type StatusKind = "success" | "error" | "unknown" | "loading"

type Meta = {
  mainLabel: string
  pillLabel: string
  bg: string
  border: string
  pillBorder: string
  pillText: string
  iconColor: string
  Icon: any
}

function getMeta(status: StatusKind): Meta {
  switch (status) {
    case "success":
      return {
        mainLabel: "Connected",
        pillLabel: "Connected",
        bg: "bg-emerald-50",
        border: "border-emerald-200",
        pillBorder: "border-emerald-300",
        pillText: "text-emerald-700",
        iconColor: "text-emerald-600",
        Icon: CheckCircle2,
      }
    case "error":
      return {
        mainLabel: "Error",
        pillLabel: "Error",
        bg: "bg-red-50",
        border: "border-red-200",
        pillBorder: "border-red-300",
        pillText: "text-red-700",
        iconColor: "text-red-600",
        Icon: AlertOctagon,
      }
    case "loading":
      return {
        mainLabel: "Checking…",
        pillLabel: "Checking…",
        bg: "bg-blue-50",
        border: "border-blue-200",
        pillBorder: "border-blue-300",
        pillText: "text-blue-700",
        iconColor: "text-blue-600",
        Icon: Loader2,
      }
    default:
      return {
        mainLabel: "Unknown",
        pillLabel: "Unknown",
        bg: "bg-gray-50",
        border: "border-gray-200",
        pillBorder: "border-gray-300",
        pillText: "text-gray-700",
        iconColor: "text-gray-500",
        Icon: Info,
      }
  }
}

export function StatusCard({
  title,
  status,
  className,
}: {
  title: string
  status: StatusKind
  className?: string
}) {
  const m = getMeta(status)
  const Icon = m.Icon

  return (
    <Card className={cn("rounded-2xl shadow-sm", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold text-slate-700">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={cn("flex items-center justify-between rounded-xl border p-5", m.bg, m.border)}>
          <div className="text-2xl font-semibold tracking-tight">{m.mainLabel}</div>
          <div
            className={cn(
              "inline-flex items-center gap-1 rounded-full border bg-white px-3 py-1 text-sm",
              m.pillBorder,
              m.pillText,
            )}
            aria-live="polite"
          >
            <Icon className={cn("h-4 w-4", status === "loading" ? "animate-spin" : "", m.iconColor)} />
            <span>{m.pillLabel}</span>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
