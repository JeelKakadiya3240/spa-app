"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle2, AlertOctagon, HelpCircle } from "lucide-react"
import { cn } from "@/lib/utils"

export type StatusKind = "success" | "error" | "warning" | "unknown"

export function StatusCard({
  title,
  status,
  className,
}: {
  title: string
  status: StatusKind
  className?: string
}) {
  const meta =
    status === "success"
      ? {
          label: "Connected",
          color: "text-green-600",
          border: "border-green-200",
          bg: "bg-green-50",
          Icon: CheckCircle2,
        }
      : status === "error"
        ? {
            label: "Error",
            color: "text-red-600",
            border: "border-red-200",
            bg: "bg-red-50",
            Icon: AlertOctagon,
          }
        : status === "warning"
          ? {
              label: "Warning",
              color: "text-amber-600",
              border: "border-amber-200",
              bg: "bg-amber-50",
              Icon: AlertOctagon,
            }
          : {
              label: "Unknown",
              color: "text-gray-600",
              border: "border-gray-200",
              bg: "bg-gray-50",
              Icon: HelpCircle,
            }

  return (
    <Card className={cn("overflow-hidden", className)}>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm text-muted-foreground">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <div className={cn("flex items-center justify-between rounded-md border p-4", meta.bg, meta.border)}>
          <div className="text-lg font-semibold">{meta.label}</div>
          <Badge variant="outline" className={meta.color}>
            <meta.Icon className="mr-1 h-4 w-4" />
            {meta.label}
          </Badge>
        </div>
      </CardContent>
    </Card>
  )
}
