import { createClient } from "@/lib/supabase/server"
import { NextResponse } from "next/server"

export async function GET() {
  try {
    const supabase = createClient()

    // Check authentication
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    // Get user role via RPC
    const { data: context, error: contextError } = await supabase.rpc("current_user_context")

    if (contextError) {
      console.error("Error getting user context:", contextError)
      return NextResponse.json({ error: "Failed to get user context" }, { status: 500 })
    }

    // Get basic stats using RLS-protected queries
    const [locationsResult, treatmentsResult, appointmentsResult, clientsResult] = await Promise.all([
      supabase.from("locations").select("id", { count: "exact", head: true }),
      supabase.from("treatments").select("id", { count: "exact", head: true }),
      supabase.from("appointments").select("id", { count: "exact", head: true }),
      supabase.from("client_profiles").select("id", { count: "exact", head: true }),
    ])

    const stats = {
      user: {
        id: user.id,
        email: user.email,
        role: context?.role || null,
      },
      counts: {
        locations: locationsResult.count || 0,
        treatments: treatmentsResult.count || 0,
        appointments: appointmentsResult.count || 0,
        clients: clientsResult.count || 0,
      },
    }

    return NextResponse.json(stats)
  } catch (error) {
    console.error("Dashboard stats error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
