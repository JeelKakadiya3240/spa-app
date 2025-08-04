import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("location_id")
    const role = searchParams.get("role")

    const supabase = createClient()

    let query = supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments!inner(
          location_id,
          is_active
        )
      `)
      .eq("is_active", true)
      .order("full_name")

    if (locationId) {
      query = query
        .eq("user_location_assignments.location_id", locationId)
        .eq("user_location_assignments.is_active", true)
    }

    if (role) {
      query = query.eq("role", role)
    }

    const { data: users, error } = await query

    if (error) {
      console.error("Error fetching users:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(users || [])
  } catch (error) {
    console.error("Error in users API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { email, full_name, first_name, last_name, role, password, is_active } = body

    if (!email || !full_name || !role) {
      return NextResponse.json({ error: "Missing required fields: email, full_name, role" }, { status: 400 })
    }

    const supabase = createClient()

    // Create user in auth
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email,
      password: password || "temp123",
      email_confirm: true,
    })

    if (authError) {
      console.error("Error creating auth user:", authError)
      return NextResponse.json({ error: authError.message }, { status: 500 })
    }

    // Create user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert({
        id: authUser.user.id,
        email,
        full_name,
        first_name: first_name || full_name.split(" ")[0],
        last_name: last_name || full_name.split(" ").slice(1).join(" "),
        role,
        is_active: is_active !== false,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (profileError) {
      console.error("Error creating user profile:", profileError)
      return NextResponse.json({ error: profileError.message }, { status: 500 })
    }

    return NextResponse.json(profile, { status: 201 })
  } catch (error) {
    console.error("Error in users POST:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { userId, ...updates } = body

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    const supabase = createClient()

    const { data: user, error } = await supabase
      .from("user_profiles")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
      .single()

    if (error) {
      console.error("Error updating user:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(user)
  } catch (error) {
    console.error("Error in users PUT:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
