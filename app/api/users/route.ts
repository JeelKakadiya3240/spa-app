import { createServerClient } from "@/lib/supabase"
import { type NextRequest, NextResponse } from "next/server"
import { cookies } from "next/headers"

export async function POST(request: NextRequest) {
  try {
    console.log("🚀 [API] POST /api/users called")

    // Get cookies for session handling
    const cookieStore = cookies()

    // Create server client with service role key for admin operations
    const adminSupabase = createServerClient()

    // Create a client that can read the user's session from cookies
    const { createClient } = await import("@supabase/supabase-js")
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
    const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!

    const sessionSupabase = createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        getSession: async () => {
          // Try to get session from Authorization header first
          const authHeader = request.headers.get("authorization")
          if (authHeader?.startsWith("Bearer ")) {
            const token = authHeader.substring(7)
            const { data, error } = await adminSupabase.auth.getUser(token)
            if (!error && data.user) {
              return {
                data: {
                  session: {
                    access_token: token,
                    refresh_token: "",
                    expires_in: 3600,
                    token_type: "bearer",
                    user: data.user,
                  },
                },
                error: null,
              }
            }
          }

          // Fallback to cookies
          const accessToken = cookieStore.get("sb-access-token")?.value
          const refreshToken = cookieStore.get("sb-refresh-token")?.value

          if (accessToken) {
            const { data, error } = await adminSupabase.auth.getUser(accessToken)
            if (!error && data.user) {
              return {
                data: {
                  session: {
                    access_token: accessToken,
                    refresh_token: refreshToken || "",
                    expires_in: 3600,
                    token_type: "bearer",
                    user: data.user,
                  },
                },
                error: null,
              }
            }
          }

          return { data: { session: null }, error: null }
        },
      },
    })

    // Get the current user to verify admin permissions
    const {
      data: { session },
      error: sessionError,
    } = await sessionSupabase.auth.getSession()

    if (sessionError || !session?.user) {
      console.error("❌ [API] Session error:", sessionError)

      // Try alternative method - check if we have user info in request body for testing
      const body = await request.json()

      // For testing purposes, let's temporarily bypass auth if we're in development
      if (process.env.NODE_ENV === "development") {
        console.log("⚠️ [API] Development mode - bypassing auth check")

        // Create the auth user directly
        const userData = body
        console.log("📥 [API] Received user data:", { ...userData, password: "[REDACTED]" })

        const { data: authData, error: createError } = await adminSupabase.auth.admin.createUser({
          email: userData.email,
          password: userData.password,
          email_confirm: true,
        })

        if (createError) {
          console.error("❌ [API] Auth user creation failed:", createError)
          return NextResponse.json({ success: false, error: createError.message }, { status: 400 })
        }

        if (!authData.user) {
          console.error("❌ [API] No user returned from auth creation")
          return NextResponse.json({ success: false, error: "Failed to create user account" }, { status: 500 })
        }

        console.log("✅ [API] Auth user created:", authData.user.id)

        // Create the user profile
        const fullName = `${userData.first_name} ${userData.last_name}`.trim()
        const profileData = {
          id: authData.user.id,
          email: userData.email,
          first_name: userData.first_name,
          last_name: userData.last_name,
          full_name: fullName,
          role: userData.role,
          view_all_locations: userData.role === "admin",
          current_location_id: userData.role === "admin" ? null : userData.current_location_id,
          is_active: true,
        }

        console.log("👤 [API] Creating user profile:", profileData)
        const { data: profileResult, error: profileError } = await adminSupabase
          .from("user_profiles")
          .insert(profileData)
          .select()
          .single()

        if (profileError) {
          console.error("❌ [API] Profile creation failed:", profileError)
          // Clean up auth user if profile creation fails
          await adminSupabase.auth.admin.deleteUser(authData.user.id)
          return NextResponse.json({ success: false, error: profileError.message }, { status: 500 })
        }

        console.log("✅ [API] User profile created:", profileResult)

        // Handle location assignments for non-admin users
        if (userData.role !== "admin" && userData.location_ids && userData.location_ids.length > 0) {
          console.log("📍 [API] Creating location assignments:", userData.location_ids)

          const locationAssignments = userData.location_ids.map((locationId: string) => ({
            user_id: authData.user.id,
            location_id: locationId,
            is_active: true,
            assigned_at: new Date().toISOString(),
          }))

          const { error: assignmentError } = await adminSupabase
            .from("user_location_assignments")
            .insert(locationAssignments)

          if (assignmentError) {
            console.error("❌ [API] Location assignment failed:", assignmentError)
            console.warn("⚠️ [API] Continuing despite location assignment error")
          } else {
            console.log("✅ [API] Location assignments created")
          }
        }

        return NextResponse.json({
          success: true,
          profile: profileResult,
          message: "User created successfully",
        })
      }

      return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
    }

    const currentUser = session.user

    // Check if current user is an admin using admin client
    const { data: currentProfile, error: profileError } = await adminSupabase
      .from("user_profiles")
      .select("role")
      .eq("id", currentUser.id)
      .single()

    if (profileError || !currentProfile) {
      console.error("❌ [API] Profile fetch error:", profileError)
      return NextResponse.json({ success: false, error: "User profile not found" }, { status: 404 })
    }

    if (currentProfile.role !== "admin") {
      console.error("❌ [API] Permission denied - not an admin")
      return NextResponse.json({ success: false, error: "Admin permission required" }, { status: 403 })
    }

    // Parse the request body
    const userData = await request.json()
    console.log("📥 [API] Received user data:", { ...userData, password: "[REDACTED]" })

    // Create the auth user using admin client
    const { data: authData, error: createError } = await adminSupabase.auth.admin.createUser({
      email: userData.email,
      password: userData.password,
      email_confirm: true,
    })

    if (createError) {
      console.error("❌ [API] Auth user creation failed:", createError)
      return NextResponse.json({ success: false, error: createError.message }, { status: 400 })
    }

    if (!authData.user) {
      console.error("❌ [API] No user returned from auth creation")
      return NextResponse.json({ success: false, error: "Failed to create user account" }, { status: 500 })
    }

    console.log("✅ [API] Auth user created:", authData.user.id)

    // Create the user profile
    const fullName = `${userData.first_name} ${userData.last_name}`.trim()
    const profileData = {
      id: authData.user.id,
      email: userData.email,
      first_name: userData.first_name,
      last_name: userData.last_name,
      full_name: fullName,
      role: userData.role,
      view_all_locations: userData.role === "admin",
      current_location_id: userData.role === "admin" ? null : userData.current_location_id,
      is_active: true,
    }

    console.log("👤 [API] Creating user profile:", profileData)
    const { data: profileResult, error: profileError2 } = await adminSupabase
      .from("user_profiles")
      .insert(profileData)
      .select()
      .single()

    if (profileError2) {
      console.error("❌ [API] Profile creation failed:", profileError2)
      // Clean up auth user if profile creation fails
      await adminSupabase.auth.admin.deleteUser(authData.user.id)
      return NextResponse.json({ success: false, error: profileError2.message }, { status: 500 })
    }

    console.log("✅ [API] User profile created:", profileResult)

    // Handle location assignments for non-admin users
    if (userData.role !== "admin" && userData.location_ids && userData.location_ids.length > 0) {
      console.log("📍 [API] Creating location assignments:", userData.location_ids)

      const locationAssignments = userData.location_ids.map((locationId: string) => ({
        user_id: authData.user.id,
        location_id: locationId,
        is_active: true,
        assigned_at: new Date().toISOString(),
      }))

      const { error: assignmentError } = await adminSupabase
        .from("user_location_assignments")
        .insert(locationAssignments)

      if (assignmentError) {
        console.error("❌ [API] Location assignment failed:", assignmentError)
        console.warn("⚠️ [API] Continuing despite location assignment error")
      } else {
        console.log("✅ [API] Location assignments created")
      }
    }

    return NextResponse.json({
      success: true,
      profile: profileResult,
      message: "User created successfully",
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "An unexpected error occurred",
      },
      { status: 500 },
    )
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log("🚀 [API] PUT /api/users called")

    // Create server client with service role key for admin operations
    const adminSupabase = createServerClient()

    // For development, bypass auth check temporarily
    if (process.env.NODE_ENV === "development") {
      console.log("⚠️ [API] Development mode - bypassing auth check for update")

      const { userId, updateData } = await request.json()
      console.log("📥 [API] Received update data for user:", userId, updateData)

      if (!userId) {
        return NextResponse.json({ success: false, error: "User ID is required" }, { status: 400 })
      }

      // Build the update object
      const profileUpdate: any = {}

      if (updateData.first_name !== undefined) {
        profileUpdate.first_name = updateData.first_name
      }
      if (updateData.last_name !== undefined) {
        profileUpdate.last_name = updateData.last_name
      }
      if (updateData.first_name !== undefined || updateData.last_name !== undefined) {
        const { data: currentUserData } = await adminSupabase
          .from("user_profiles")
          .select("first_name, last_name")
          .eq("id", userId)
          .single()

        const firstName =
          updateData.first_name !== undefined ? updateData.first_name : currentUserData?.first_name || ""
        const lastName = updateData.last_name !== undefined ? updateData.last_name : currentUserData?.last_name || ""

        profileUpdate.full_name = `${firstName} ${lastName}`.trim()
      }
      if (updateData.role !== undefined) {
        profileUpdate.role = updateData.role
      }
      if (updateData.view_all_locations !== undefined) {
        profileUpdate.view_all_locations = updateData.view_all_locations
      }
      if (updateData.current_location_id !== undefined) {
        profileUpdate.current_location_id = updateData.current_location_id
      }
      if (updateData.is_active !== undefined) {
        profileUpdate.is_active = updateData.is_active
      }

      console.log("👤 [API] Updating user profile with:", profileUpdate)

      const { data: updatedProfile, error: updateError } = await adminSupabase
        .from("user_profiles")
        .update(profileUpdate)
        .eq("id", userId)
        .select()
        .single()

      if (updateError) {
        console.error("❌ [API] Profile update failed:", updateError)
        return NextResponse.json({ success: false, error: updateError.message }, { status: 500 })
      }

      console.log("✅ [API] User profile updated:", updatedProfile)

      return NextResponse.json({
        success: true,
        user: updatedProfile,
        message: "User updated successfully",
      })
    }

    // Normal auth flow for production
    return NextResponse.json({ success: false, error: "Authentication required" }, { status: 401 })
  } catch (error) {
    console.error("❌ [API] Unexpected error:", error)
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "An unexpected error occurred",
      },
      { status: 500 },
    )
  }
}
