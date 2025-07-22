import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

// Helper function to check admin access
async function checkAdminAccess(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return { hasAccess: false, error: "No authorization token" }
    }

    const token = authHeader.substring(7)

    // Verify the JWT token and get user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token)

    if (userError || !user) {
      return { hasAccess: false, error: "Invalid token" }
    }

    // Get user profile to check role
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return { hasAccess: false, error: "User profile not found" }
    }

    if (profile.role !== "admin") {
      return { hasAccess: false, error: "Admin access required" }
    }

    return { hasAccess: true, userId: user.id }
  } catch (error) {
    return { hasAccess: false, error: "Access verification failed" }
  }
}

export async function POST(request: NextRequest) {
  // Check admin access first
  const { hasAccess, error: accessError, userId: currentUserId } = await checkAdminAccess(request)

  if (!hasAccess) {
    console.log("❌ [API] Access denied:", accessError)
    return NextResponse.json({ error: accessError }, { status: 403 })
  }

  try {
    console.log("🔄 [API] POST /api/users/reactivate - Reactivating user...")

    const body = await request.json()
    const { userId, locationIds = [] } = body

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    console.log("📝 [API] Reactivating user:", userId, "with locations:", locationIds)

    // Step 1: Get user info to check role
    const { data: userToReactivate, error: userFetchError } = await supabase
      .from("user_profiles")
      .select("role, full_name")
      .eq("id", userId)
      .single()

    if (userFetchError) {
      console.error("❌ [API] Error fetching user to reactivate:", userFetchError)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    // Step 2: Reactivate user profile
    const { data: reactivatedUser, error: profileError } = await supabase
      .from("user_profiles")
      .update({
        is_active: true,
        reactivated_at: new Date().toISOString(),
        reactivated_by: currentUserId,
        deactivated_at: null,
        deactivated_by: null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", userId)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] Error reactivating user profile:", profileError)
      return NextResponse.json({ error: profileError.message }, { status: 500 })
    }

    // Step 3: Handle location assignments for non-admin users
    if (userToReactivate.role !== "admin" && locationIds.length > 0) {
      console.log("🔄 [API] Managing location assignments for reactivated user...")

      // First, get existing assignments to see what we're working with
      const { data: existingAssignments, error: fetchError } = await supabase
        .from("user_location_assignments")
        .select("id, location_id, is_active")
        .eq("user_id", userId)

      if (fetchError) {
        console.error("❌ [API] Error fetching existing assignments:", fetchError)
        return NextResponse.json({ error: "Failed to fetch existing location assignments" }, { status: 500 })
      }

      console.log("📋 [API] Found existing assignments:", existingAssignments?.length || 0)

      // Create a map of existing assignments by location_id
      const existingMap = new Map()
      if (existingAssignments) {
        existingAssignments.forEach((assignment) => {
          existingMap.set(assignment.location_id, assignment)
        })
      }

      // Process each requested location
      const assignmentPromises = locationIds.map(async (locationId: string) => {
        const existing = existingMap.get(locationId)

        if (existing) {
          // Update existing assignment to be active
          console.log(`🔄 [API] Reactivating existing assignment for location ${locationId}`)
          return supabase
            .from("user_location_assignments")
            .update({
              is_active: true,
              assigned_at: new Date().toISOString(),
              assigned_by: currentUserId,
              assigned_until: null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existing.id)
        } else {
          // Create new assignment
          console.log(`➕ [API] Creating new assignment for location ${locationId}`)
          return supabase.from("user_location_assignments").insert({
            user_id: userId,
            location_id: locationId,
            assigned_by: currentUserId,
            assigned_at: new Date().toISOString(),
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
        }
      })

      // Execute all assignment operations
      const results = await Promise.allSettled(assignmentPromises)

      // Check for any failures
      const failures = results.filter((result) => result.status === "rejected")
      if (failures.length > 0) {
        console.error("❌ [API] Some location assignments failed:", failures)
        console.warn("⚠️ [API] User reactivated but some location assignments failed")
      } else {
        console.log("✅ [API] All location assignments processed successfully")
      }

      // Deactivate any existing assignments that weren't in the new selection
      if (existingAssignments && existingAssignments.length > 0) {
        const assignmentsToDeactivate = existingAssignments.filter(
          (assignment) => !locationIds.includes(assignment.location_id) && assignment.is_active,
        )

        if (assignmentsToDeactivate.length > 0) {
          console.log(`🔄 [API] Deactivating ${assignmentsToDeactivate.length} unselected assignments`)
          const deactivatePromises = assignmentsToDeactivate.map((assignment) =>
            supabase
              .from("user_location_assignments")
              .update({
                is_active: false,
                assigned_until: new Date().toISOString(),
                updated_at: new Date().toISOString(),
              })
              .eq("id", assignment.id),
          )

          await Promise.allSettled(deactivatePromises)
        }
      }
    }

    // Step 4: Update auth user metadata to reflect reactivation
    try {
      await supabase.auth.admin.updateUserById(userId, {
        user_metadata: {
          is_active: true,
          reactivated_at: new Date().toISOString(),
          reactivated_by: currentUserId,
        },
      })
      console.log("✅ [API] Auth user metadata updated for reactivation")
    } catch (authUpdateError) {
      console.warn("⚠️ [API] Failed to update auth user for reactivation:", authUpdateError)
    }

    console.log("✅ [API] User reactivated successfully")
    return NextResponse.json({
      message: "User reactivated successfully",
      user: reactivatedUser,
      locationAssignments: userToReactivate.role !== "admin" ? locationIds.length : 0,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in POST /api/users/reactivate:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
