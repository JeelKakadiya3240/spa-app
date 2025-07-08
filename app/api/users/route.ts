import { type NextRequest, NextResponse } from "next/server"
import { createServerClient } from "@supabase/ssr"
import { cookies } from "next/headers"

export async function GET(request: NextRequest) {
  console.log("🚀 [API] GET /api/users called")

  try {
    const cookieStore = await cookies()

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // The `setAll` method was called from a Server Component.
            // This can be ignored if you have middleware refreshing
            // user sessions.
          }
        },
      },
    })

    // Get all users with their location assignments
    const { data: usersWithAssignments, error: usersError } = await supabase
      .from("user_profiles")
      .select(`
        *,
        user_location_assignments (
          id,
          location_id,
          assigned_at,
          assigned_until,
          is_active,
          locations (
            id,
            name,
            city,
            state
          )
        )
      `)
      .order("created_at", { ascending: false })

    if (usersError) {
      console.error("❌ [API] Error fetching users with assignments:", usersError)
      return NextResponse.json({ success: false, error: usersError.message }, { status: 500 })
    }

    // Get all users without assignments (users not in the first query)
    const usersWithAssignmentIds = usersWithAssignments?.map((u) => u.id) || []

    let usersWithoutAssignments: any[] = []

    if (usersWithAssignmentIds.length > 0) {
      // Only query for users without assignments if there are users with assignments
      const { data: noAssignUsers, error: noAssignError } = await supabase
        .from("user_profiles")
        .select("*")
        .not("id", "in", `(${usersWithAssignmentIds.map((id) => `"${id}"`).join(",")})`)
        .order("created_at", { ascending: false })

      if (noAssignError) {
        console.error("❌ [API] Error fetching users without assignments:", noAssignError)
        // Continue without these users rather than failing completely
      } else {
        usersWithoutAssignments = noAssignUsers || []
      }
    } else {
      // If no users have assignments, get all users
      const { data: allUsers, error: allUsersError } = await supabase
        .from("user_profiles")
        .select("*")
        .order("created_at", { ascending: false })

      if (allUsersError) {
        console.error("❌ [API] Error fetching all users:", allUsersError)
        return NextResponse.json({ success: false, error: allUsersError.message }, { status: 500 })
      }

      usersWithoutAssignments = allUsers || []
    }

    // Combine and format the data
    const allUsers = [
      ...(usersWithAssignments || []),
      ...usersWithoutAssignments.map((user) => ({
        ...user,
        user_location_assignments: [],
      })),
    ]

    // Remove duplicates based on user ID
    const uniqueUsers = allUsers.filter((user, index, self) => index === self.findIndex((u) => u.id === user.id))

    console.log("✅ [API] Successfully fetched users:", uniqueUsers.length)

    return NextResponse.json({
      success: true,
      users: uniqueUsers,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in GET /api/users:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  console.log("🚀 [API] POST /api/users called")

  try {
    const body = await request.json()
    const cookieStore = await cookies()

    const supabase = createServerClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) => cookieStore.set(name, value, options))
          } catch {
            // The `setAll` method was called from a Server Component.
          }
        },
      },
    })

    // Create user in auth.users first
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email: body.email,
      password: body.password || "TempPassword123!",
      email_confirm: true,
    })

    if (authError) {
      console.error("❌ [API] Error creating auth user:", authError)
      return NextResponse.json({ success: false, error: authError.message }, { status: 400 })
    }

    // Create user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .insert({
        id: authUser.user.id,
        email: body.email,
        full_name: body.full_name,
        first_name: body.first_name,
        last_name: body.last_name,
        role: body.role || "office",
        is_active: body.is_active !== false,
      })
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] Error creating user profile:", profileError)
      // Clean up auth user if profile creation fails
      await supabase.auth.admin.deleteUser(authUser.user.id)
      return NextResponse.json({ success: false, error: profileError.message }, { status: 400 })
    }

    console.log("✅ [API] Successfully created user:", profile.id)

    return NextResponse.json({
      success: true,
      user: profile,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in POST /api/users:", error)
    return NextResponse.json({ success: false, error: "Internal server error" }, { status: 500 })
  }
}
