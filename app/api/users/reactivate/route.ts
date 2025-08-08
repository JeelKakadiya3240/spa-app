import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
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
  try {
    console.log("🔄 [API] POST /api/users/reactivate - Reactivating user...")

    // Check admin access first
    const { hasAccess, error: accessError, userId: currentUserId } = await checkAdminAccess(request)

    if (!hasAccess) {
      console.log("❌ [API] Access denied:", accessError)
      return NextResponse.json({ error: accessError }, { status: 403 })
    }

    const body = await request.json()
    const { userId, locationIds = [] } = body

    if (!userId) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    console.log("📝 [API] Reactivating user:", { userId, locationCount: locationIds.length })

    // Step 1: Get user profile to check current status
    const { data: userProfile, error: profileError } = await supabase
      .from("user_profiles")
      .select("*")
      .eq("id", userId)
      .single()

    if (profileError) {
      console.error("❌ [API] Error fetching user profile:", profileError)
      return NextResponse.json({ error: "User not found" }, { status: 404 })
    }

    if (userProfile.is_active) {
      return NextResponse.json({ error: "User is already active" }, { status: 400 })
    }

    // Step 2: Validate location IDs if provided (skip for admin users)
    if (userProfile.role !== "admin" && locationIds.length === 0) {
      return NextResponse.json({ error: "Location assignments required for non-admin users" }, { status: 400 })
    }

    if (locationIds.length > 0) {
      const { data: validLocations, error: locationValidationError } = await supabase
        .from("locations")
        .select("id, name")
        .in("id", locationIds)
        .eq("is_active", true)

      if (locationValidationError) {
        console.error("❌ [API] Error validating locations:", locationValidationError)
        return NextResponse.json({ error: "Failed to validate locations" }, { status: 500 })
      }

      const validLocationIds = validLocations?.map((loc) => loc.id) || []
      const invalidLocationIds = locationIds.filter((id: string) => !validLocationIds.includes(id))

      if (invalidLocationIds.length > 0) {
        return NextResponse.json({ error: `Invalid location IDs: ${invalidLocationIds.join(", ")}` }, { status: 400 })
      }
    }

    // Step 3: Reactivate user profile
    const { data: reactivatedUser, error: reactivateError } = await supabase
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

    if (reactivateError) {
      console.error("❌ [API] Error reactivating user profile:", reactivateError)
      return NextResponse.json({ error: reactivateError.message }, { status: 500 })
    }

    console.log("✅ [API] User profile reactivated")

    // Step 4: Create location assignments if provided
    let locationAssignments: any[] = []
    if (locationIds.length > 0) {
      console.log("📍 [API] Creating location assignments...")

      // Handle each location assignment individually to avoid duplicate key errors
      for (const locationId of locationIds) {
        // Check if an assignment already exists (active or inactive)
        const { data: existingAssignment, error: checkError } = await supabase
          .from("user_location_assignments")
          .select("id, is_active")
          .eq("user_id", userId)
          .eq("location_id", locationId)
          .maybeSingle()

        if (checkError) {
          console.error("❌ [API] Error checking existing assignment:", checkError)
          continue // Skip this assignment and continue with others
        }

        if (existingAssignment) {
          if (!existingAssignment.is_active) {
            // Reactivate existing inactive assignment
            console.log("🔄 [API] Reactivating existing assignment for location:", locationId)
            const { error: reactivateAssignmentError } = await supabase
              .from("user_location_assignments")
              .update({
                is_active: true,
                assigned_until: null,
                updated_at: new Date().toISOString(),
              })
              .eq("id", existingAssignment.id)

            if (reactivateAssignmentError) {
              console.error("❌ [API] Error reactivating assignment:", reactivateAssignmentError)
            }
          }
          // If already active, skip
        } else {
          // Create new assignment
          console.log("➕ [API] Creating new assignment for location:", locationId)
          const { error: createError } = await supabase.from("user_location_assignments").insert({
            user_id: userId,
            location_id: locationId,
            assigned_at: new Date().toISOString(),
            is_active: true,
            created_at: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })

          if (createError) {
            console.error("❌ [API] Error creating assignment:", createError)
          }
        }
      }

      // Get updated assignments with location details
      const { data: updatedAssignments, error: assignmentError } = await supabase
        .from("user_location_assignments")
        .select("id, location_id, assigned_at, assigned_until, is_active")
        .eq("user_id", userId)
        .eq("is_active", true)

      if (!assignmentError && updatedAssignments && updatedAssignments.length > 0) {
        // Get location details
        const assignmentLocationIds = updatedAssignments.map((a) => a.location_id)
        const { data: locationDetails, error: locationDetailsError } = await supabase
          .from("locations")
          .select("id, name, slug, city, state, is_active")
          .in("id", assignmentLocationIds)

        if (!locationDetailsError && locationDetails) {
          locationAssignments = updatedAssignments.map((assignment) => {
            const location = locationDetails.find((loc) => loc.id === assignment.location_id)
            return {
              ...assignment,
              locations: location || null,
            }
          })
        } else {
          locationAssignments = updatedAssignments
        }
      }

      console.log("✅ [API] Location assignments created:", locationAssignments.length)
    }

    // Step 5: Update auth user metadata to reflect reactivation
    try {
      await supabase.auth.admin.updateUserById(userId, {
        user_metadata: {
          is_active: true,
          reactivated_at: new Date().toISOString(),
        },
      })
      console.log("✅ [API] Auth user metadata updated for reactivation")
    } catch (authUpdateError) {
      console.warn("⚠️ [API] Failed to update auth user for reactivation:", authUpdateError)
    }

    // Return reactivated user with assignments
    const completeUser = {
      ...reactivatedUser,
      user_location_assignments: locationAssignments,
    }

    console.log("🎉 [API] User reactivated successfully")
    return NextResponse.json(completeUser)
  } catch (error) {
    console.error("❌ [API] Unexpected error in POST /api/users/reactivate:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
