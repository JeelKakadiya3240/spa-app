import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET() {
  try {
    const supabase = createClient()

    // Get basic stats
    const [locationsResult, clientsResult, appointmentsResult, treatmentsResult] = await Promise.allSettled([
      supabase.from("locations").select("count", { count: "exact" }).eq("is_active", true),
      supabase.from("clients").select("count", { count: "exact" }).eq("is_active", true),
      supabase.from("appointments").select("count", { count: "exact" }),
      supabase.from("treatments").select("count", { count: "exact" }).eq("is_active", true),
    ])

    const stats = {
      locations: locationsResult.status === "fulfilled" ? locationsResult.value.count || 0 : 0,
      clients: clientsResult.status === "fulfilled" ? clientsResult.value.count || 0 : 0,
      appointments: appointmentsResult.status === "fulfilled" ? appointmentsResult.value.count || 0 : 0,
      treatments: treatmentsResult.status === "fulfilled" ? treatmentsResult.value.count || 0 : 0,
    }

    return NextResponse.json({ success: true, data: stats })
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return NextResponse.json(
      { error: error instanceof Error ? error.message : "Failed to fetch dashboard stats" },
      { status: 500 },
    )
  }
}
