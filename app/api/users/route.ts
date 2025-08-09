import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase/service-role"
import { requireAdminApi } from "@/lib/api-auth"

export async function GET(request: NextRequest) {
  const access = await requireAdminApi(request)
  if (!access.ok) {
    return NextResponse.json({ success: false, error: access.error }, { status: access.status })
  }

  const supabase = createServiceRoleClient()

  const { data: users, error: usersError } = await supabase
    .from("user_profiles")
    .select(
      `
      *,
      user_location_assignments (
        location_id,
        locations (
          id,
          name,
          slug
        )
      )
    `,
    )
    .order("created_at", { ascending: false })

  if (usersError) {
    return NextResponse.json({ success: false, error: "Failed to fetch users" }, { status: 500 })
  }

  return NextResponse.json({ success: true, users: users || [] })
}

export async function POST(request: NextRequest) {
  const access = await requireAdminApi(request)
  if (!access.ok) {
    return NextResponse.json({ success: false, error: access.error }, { status: access.status })
  }

  const supabase = createServiceRoleClient()
  const body = await request.json()

  const {
    email,
    password,
    first_name,
    last_name,
    role = "staff",
    phone,
    current_location_id,
    view_all_locations = false,
    location_ids = [],
  } = body

  if (!email || !password || !first_name || !last_name) {
    return NextResponse.json({ success: false, error: "Missing required fields" }, { status: 400 })
  }

  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email: String(email).toLowerCase().trim(),
    password,
    email_confirm: true,
  })
  if (authError || !authUser?.user) {
    return NextResponse.json({ success: false, error: authError?.message || "Auth creation failed" }, { status: 400 })
  }

  const { data: profile, error: profileError } = await supabase
    .from("user_profiles")
    .insert({
      id: authUser.user.id,
      email: String(email).toLowerCase().trim(),
      first_name,
      last_name,
      role,
      phone,
      current_location_id,
      view_all_locations,
      is_active: true,
    })
    .select()
    .single()

  if (profileError || !profile) {
    // cleanup auth user if profile creation fails
    await supabase.auth.admin.deleteUser(authUser.user.id)
    return NextResponse.json({ success: false, error: "Failed to create user profile" }, { status: 500 })
  }

  if (Array.isArray(location_ids) && location_ids.length > 0) {
    const assignments = location_ids.map((locationId: string) => ({
      user_id: profile.id,
      location_id: locationId,
    }))
    await supabase.from("user_location_assignments").insert(assignments)
    // We intentionally don't fail the whole operation for assignment errors
  }

  return NextResponse.json({ success: true, user: profile })
}
