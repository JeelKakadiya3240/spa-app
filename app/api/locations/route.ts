import { createClient } from "@/lib/supabase/server"
import { type NextRequest, NextResponse } from "next/server"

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

    // Get locations (RLS will handle access control)
    const { data: locations, error } = await supabase.from("locations").select("*").eq("is_active", true)

    if (error) {
      console.error("Error fetching locations:", error)
      return NextResponse.json({ error: "Failed to fetch locations" }, { status: 500 })
    }

    return NextResponse.json({ locations })
  } catch (error) {
    console.error("Locations API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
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

    // Check if user has admin role
    const { data: context, error: contextError } = await supabase.rpc("current_user_context")

    if (contextError || !context?.role || !["admin", "owner"].includes(context.role)) {
      return NextResponse.json({ error: "Insufficient permissions" }, { status: 403 })
    }

    const body = await request.json()
    const { name, slug, address, phone, email } = body

    // Create location (RLS will handle access control)
    const { data: location, error } = await supabase
      .from("locations")
      .insert({
        name,
        slug,
        address,
        phone,
        email,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating location:", error)
      return NextResponse.json({ error: "Failed to create location" }, { status: 500 })
    }

    return NextResponse.json({ location }, { status: 201 })
  } catch (error) {
    console.error("Create location API error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
