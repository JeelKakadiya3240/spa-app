import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase"
import { createServerClient, type CookieOptions } from '@supabase/ssr'

// Helper function to create server client from request
function createServerSupabaseClient(request: NextRequest) {
  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        get(name: string) {
          return request.cookies.get(name)?.value
        },
        set(name: string, value: string, options: CookieOptions) {
          // No-op for API routes
        },
        remove(name: string, options: CookieOptions) {
          // No-op for API routes
        },
      },
    }
  )
}

// Helper function to check admin access
async function checkAdminAccess(request: NextRequest) {
  try {
    console.log("🔍 [API] Checking admin access...")
    
    // Create server client from request (handles cookies/session)
    const supabase = createServerSupabaseClient(request)
    
    // Get current user from session
    const { data: { user }, error: userError } = await supabase.auth.getUser()

    if (userError || !user) {
      console.error("❌ [API] No authenticated user:", userError?.message)
      return { hasAccess: false, error: "Authentication required" }
    }

    console.log("✅ [API] User authenticated:", user.id)
    
    // Now use service role client for database operations
    const serviceRoleSupabase = createServiceRoleClient()
    
    // Get user profile to check role using the service role client
    const { data: profile, error: profileError } = await serviceRoleSupabase
      .from("user_profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      console.error("❌ [API] Profile fetch failed:", profileError?.message)
      return { hasAccess: false, error: "User profile not found" }
    }

    if (!profile.is_active) {
      console.log("❌ [API] User account is deactivated")
      return { hasAccess: false, error: "Account deactivated" }
    }

    if (profile.role !== "admin") {
      console.log("❌ [API] User is not admin, role:", profile.role)
      return { hasAccess: false, error: "Admin access required" }
    }

    console.log("✅ [API] Admin access verified")
    return { hasAccess: true, userId: user.id }
  } catch (error) {
    console.error("❌ [API] Access verification error:", error)
    return { hasAccess: false, error: "Access verification failed" }
  }
}

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 [API] GET /api/users - Fetching users...")

    // Check admin access first
    const { hasAccess, error: accessError } = await checkAdminAccess(request)

    if (!hasAccess) {
      console.log("❌ [API] Access denied:", accessError)
      return NextResponse.json({ error: accessError }, { status: 403 })
    }

    const supabase = createServiceRoleClient()
    const { searchParams } = new URL(request.url)
    const userId = searchParams.get("id")

    if (userId) {
      // Get specific user
      console.log("🔍 [API] Fetching specific user:", userId)

      const { data: userProfile, error: userError } = await supabase
        .from("user_profiles")
        .select("*")
        .eq("id", userId)
        .single()

      if (userError) {
        console.error("❌ [API] Error fetching user profile:", userError)
        return NextResponse.json({ error: userError.message }, { status: 500 })
      }

      // Get location assignments separately
      const { data: assignments, error: assignmentError } = await supabase
        .from("user_location_assignments")
        .select("id, location_id, assigned_at, assigned_until, is_active")
        .eq("user_id", userId)
        .eq("is_active", true)

      if (assignmentError) {
        console.error("❌ [API] Error fetching location assignments:", assignmentError)
        return NextResponse.json({ error: assignmentError.message }, { status: 500 })
      }

      // Get location details for assignments
      const locationIds = assignments?.map((a) => a.location_id) || []
      let locations = []

      if (locationIds.length > 0) {
        const { data: locationData, error: locationError } = await supabase
          .from("locations")
          .select("id, name, slug, city, state, is_active")
          .in("id", locationIds)

        if (locationError) {
          console.error("❌ [API] Error fetching locations:", locationError)
        } else {
          locations = locationData || []
        }
      }

      // Enrich assignments with location data
      const enrichedAssignments =
        assignments?.map((assignment) => {
          const location = locations.find((loc) => loc.id === assignment.location_id)
          return {
            ...assignment,
            locations: location || null,
          }
        }) || []

      const userWithAssignments = {
        ...userProfile,
        user_location_assignments: enrichedAssignments,
      }

      console.log("✅ [API] User fetched successfully")
      return NextResponse.json({ success: true, user: userWithAssignments })
    }

    // Get all users
    const { data: userProfiles, error: profilesError } = await supabase
      .from("user_profiles")
      .select("*")
      .order("created_at", { ascending: false })

    if (profilesError) {
      console.error("❌ [API] Error fetching user profiles:", profilesError)
      return NextResponse.json({ error: "Failed to fetch user profiles" }, { status: 500 })
    }

    // Get all location assignments separately
    const userIds = userProfiles.map((user) => user.id)
    let allAssignments = []

    if (userIds.length > 0) {
      const { data: assignmentData, error: assignmentsError } = await supabase
        .from("user_location_assignments")
        .select("id, user_id, location_id, assigned_at, assigned_until, is_active")
        .in("user_id", userIds)
        .eq("is_active", true)

      if (assignmentsError) {
        console.error("❌ [API] Error fetching location assignments:", assignmentsError)
      } else {
        allAssignments = assignmentData || []
      }
    }

    // Get all locations referenced in assignments
    const allLocationIds = [...new Set(allAssignments.map((a) => a.location_id))]
    let allLocations = []

    if (allLocationIds.length > 0) {
      const { data: locationData, error: locationError } = await supabase
        .from("locations")
        .select("id, name, slug, city, state, is_active")
        .in("id", allLocationIds)

      if (locationError) {
        console.error("❌ [API] Error fetching locations:", locationError)
      } else {
        allLocations = locationData || []
      }
    }

    // Combine user profiles with their location assignments
    const usersWithAssignments = userProfiles.map((user) => {
      const userAssignments = allAssignments.filter((assignment) => assignment.user_id === user.id)

      // Enrich assignments with location data
      const enrichedAssignments = userAssignments.map((assignment) => {
        const location = allLocations.find((loc) => loc.id === assignment.location_id)
        return {
          ...assignment,
          locations: location || null,
        }
      })

      return {
        ...user,
        user_location_assignments: enrichedAssignments,
      }
    })

    console.log("✅ [API] Users fetched successfully:", usersWithAssignments.length)
    return NextResponse.json({ success: true, users: usersWithAssignments })
  } catch (error) {
    console.error("❌ [API] Unexpected error in GET /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("➕ [API] POST /api/users - Creating user...")

    // Check admin access first
    const { hasAccess, error: accessError } = await checkAdminAccess(request)

    if (!hasAccess) {
      console.log("❌ [API] Access denied:", accessError)
      return NextResponse.json({ error: accessError }, { status: 403 })
    }

    const supabase = createServiceRoleClient()
    const body = await request.json()
    const { email, first_name, last_name, role, location_ids = [], password = "temppass123", phone } = body

    // Validate required fields
    if (!email || !first_name || !last_name || !role) {
      return NextResponse.json(
        { error: "Missing required fields: email, first_name, last_name, role" },
        { status: 400 },
      )
    }

    // Validate role
    const validRoles = ["admin", "office", "aesthetician", "consultant"]
    if (!validRoles.includes(role)) {
      return NextResponse.json({ error: `Invalid role. Must be one of: ${validRoles.join(", ")}` }, { status: 400 })
    }

    // Create full name
    const full_name = `${first_name} ${last_name}`.trim()

    console.log("📝 [API] Creating user with data:", { email, full_name, role, location_count: location_ids.length })

    // Step 1: Create auth user
    console.log("🔐 [API] Creating auth user...")
    const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: {
        full_name,
        first_name,
        last_name,
        role,
      },
    })

    if (authError || !authUser.user) {
      console.error("❌ [API] Error creating auth user:", authError)
      return NextResponse.json({ error: `Failed to create auth user: ${authError?.message}` }, { status: 500 })
    }

    console.log("✅ [API] Auth user created:", authUser.user.id)

    try {
      // Step 2: Create user profile
      console.log("👤 [API] Creating user profile...")
      const { data: userProfile, error: profileError } = await supabase
        .from("user_profiles")
        .insert({
          id: authUser.user.id,
          email,
          first_name,
          last_name,
          full_name,
          phone: phone || null,
          role,
          is_active: true,
          view_all_locations: role === "admin", // Admins can view all locations by default
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (profileError) {
        console.error("❌ [API] Error creating user profile:", profileError)
        // Cleanup: Delete auth user
        await supabase.auth.admin.deleteUser(authUser.user.id)
        return NextResponse.json({ error: `Failed to create user profile: ${profileError.message}` }, { status: 500 })
      }

      console.log("✅ [API] User profile created:", userProfile.id)

      // Step 3: Create location assignments if provided (skip for admins with view_all_locations)
      let locationAssignments: any[] = []
      if (location_ids && location_ids.length > 0 && role !== "admin") {
        console.log("📍 [API] Creating location assignments for:", location_ids)

        // Validate location IDs exist and are active
        const { data: validLocations, error: locationValidationError } = await supabase
          .from("locations")
          .select("id, name")
          .in("id", location_ids)
          .eq("is_active", true)

        if (locationValidationError) {
          console.error("❌ [API] Error validating locations:", locationValidationError)
          // Cleanup
          await supabase.auth.admin.deleteUser(authUser.user.id)
          await supabase.from("user_profiles").delete().eq("id", authUser.user.id)
          return NextResponse.json({ error: "Failed to validate locations" }, { status: 500 })
        }

        const validLocationIds = validLocations?.map((loc) => loc.id) || []
        const invalidLocationIds = location_ids.filter((id: string) => !validLocationIds.includes(id))

        if (invalidLocationIds.length > 0) {
          console.error("❌ [API] Invalid location IDs:", invalidLocationIds)
          // Cleanup
          await supabase.auth.admin.deleteUser(authUser.user.id)
          await supabase.from("user_profiles").delete().eq("id", authUser.user.id)
          return NextResponse.json({ error: `Invalid location IDs: ${invalidLocationIds.join(", ")}` }, { status: 400 })
        }

        // Create assignments for valid locations
        const assignmentData = validLocationIds.map((locationId) => ({
          user_id: authUser.user.id,
          location_id: locationId,
          assigned_at: new Date().toISOString(),
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }))

        console.log("📝 [API] Inserting location assignments:", assignmentData.length)

        const { data: assignments, error: assignmentError } = await supabase
          .from("user_location_assignments")
          .insert(assignmentData)
          .select()

        if (assignmentError) {
          console.error("❌ [API] Error creating location assignments:", assignmentError)
          // Cleanup
          await supabase.auth.admin.deleteUser(authUser.user.id)
          await supabase.from("user_profiles").delete().eq("id", authUser.user.id)
          return NextResponse.json({ error: "Failed to create location assignments" }, { status: 500 })
        }

        // Get location details for the assignments
        if (assignments && assignments.length > 0) {
          const assignmentLocationIds = assignments.map((a) => a.location_id)
          const { data: locationDetails, error: locationDetailsError } = await supabase
            .from("locations")
            .select("id, name, slug, city, state, is_active")
            .in("id", assignmentLocationIds)

          if (!locationDetailsError && locationDetails) {
            locationAssignments = assignments.map((assignment) => {
              const location = locationDetails.find((loc) => loc.id === assignment.location_id)
              return {
                ...assignment,
                locations: location || null,
              }
            })
          } else {
            locationAssignments = assignments
          }
        }

        console.log("✅ [API] Location assignments created:", locationAssignments.length)
      }

      // Return the complete user with assignments
      const completeUser = {
        ...userProfile,
        user_location_assignments: locationAssignments,
      }

      console.log("🎉 [API] User created successfully:", completeUser.email)
      return NextResponse.json({ success: true, user: completeUser }, { status: 201 })
    } catch (error) {
      console.error("❌ [API] Error in user creation process:", error)
      // Cleanup auth user
      await supabase.auth.admin.deleteUser(authUser.user.id)
      return NextResponse.json({ error: "Failed to create user" }, { status: 500 })
    }
  } catch (error) {
    console.error("❌ [API] Unexpected error in POST /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log("✏️ [API] PUT /api/users - Updating user...")

    // Check admin access first
    const { hasAccess, error: accessError } = await checkAdminAccess(request)

    if (!hasAccess) {
      console.log("❌ [API] Access denied:", accessError)
      return NextResponse.json({ error: accessError }, { status: 403 })
    }

    const supabase = createServiceRoleClient()
    const body = await request.json()
    const { id, email, first_name, last_name, phone, role, location_ids, is_active, view_all_locations } = body

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    console.log("📝 [API] Updating user:", {
      id,
      email,
      first_name,
      last_name,
      role,
      location_count: location_ids?.length,
    })

    // Step 1: Update user profile
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (email !== undefined) updateData.email = email
    if (first_name !== undefined) updateData.first_name = first_name
    if (last_name !== undefined) updateData.last_name = last_name
    if (phone !== undefined) updateData.phone = phone
    if (role !== undefined) updateData.role = role
    if (is_active !== undefined) updateData.is_active = is_active
    if (view_all_locations !== undefined) updateData.view_all_locations = view_all_locations

    // Update full_name if first_name or last_name changed
    if (first_name !== undefined || last_name !== undefined) {
      // Get current values if only one is being updated
      const { data: currentUser } = await supabase
        .from("user_profiles")
        .select("first_name, last_name")
        .eq("id", id)
        .single()

      const finalFirstName = first_name !== undefined ? first_name : currentUser?.first_name || ""
      const finalLastName = last_name !== undefined ? last_name : currentUser?.last_name || ""
      updateData.full_name = `${finalFirstName} ${finalLastName}`.trim()
    }

    const { data: updatedProfile, error: profileError } = await supabase
      .from("user_profiles")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] Error updating user profile:", profileError)
      return NextResponse.json({ error: profileError.message }, { status: 500 })
    }

    console.log("✅ [API] User profile updated")

    // Step 2: Update auth user metadata
    try {
      const authUpdateData: any = {}
      if (email !== undefined) authUpdateData.email = email
      if (first_name !== undefined || last_name !== undefined || role !== undefined) {
        authUpdateData.user_metadata = {
          full_name: updatedProfile.full_name,
          first_name: updatedProfile.first_name,
          last_name: updatedProfile.last_name,
          role: updatedProfile.role,
        }
      }

      if (Object.keys(authUpdateData).length > 0) {
        await supabase.auth.admin.updateUserById(id, authUpdateData)
        console.log("✅ [API] Auth user metadata updated")
      }
    } catch (authUpdateError) {
      console.warn("⚠️ [API] Failed to update auth user metadata:", authUpdateError)
      // Continue with the process even if auth update fails
    }

    // Step 3: Handle location assignments if provided (skip for admins with view_all_locations)
    let locationAssignments: any[] = []
    if (location_ids !== undefined && !updatedProfile.view_all_locations) {
      console.log("📍 [API] Updating location assignments...")

      // Get current active assignments
      const { data: currentAssignments, error: currentError } = await supabase
        .from("user_location_assignments")
        .select("location_id")
        .eq("user_id", id)
        .eq("is_active", true)

      if (currentError) {
        console.error("❌ [API] Error fetching current assignments:", currentError)
        return NextResponse.json({ error: "Failed to fetch current assignments" }, { status: 500 })
      }

      const currentLocationIds = currentAssignments?.map((a) => a.location_id) || []

      // Determine changes
      const locationsToAdd = location_ids.filter((locId: string) => !currentLocationIds.includes(locId))
      const locationsToRemove = currentLocationIds.filter((locId) => !location_ids.includes(locId))

      console.log("📝 [API] Assignment changes:", {
        toAdd: locationsToAdd.length,
        toRemove: locationsToRemove.length,
      })

      // Remove assignments
      if (locationsToRemove.length > 0) {
        const { error: removeError } = await supabase
          .from("user_location_assignments")
          .update({
            is_active: false,
            assigned_until: new Date().toISOString(),
            updated_at: new Date().toISOString(),
          })
          .eq("user_id", id)
          .in("location_id", locationsToRemove)
          .eq("is_active", true)

        if (removeError) {
          console.error("❌ [API] Error removing assignments:", removeError)
        }
      }

      // Add new assignments
      if (locationsToAdd.length > 0) {
        // Validate new location IDs
        const { data: validLocations, error: validationError } = await supabase
          .from("locations")
          .select("id")
          .in("id", locationsToAdd)
          .eq("is_active", true)

        if (validationError) {
          console.error("❌ [API] Error validating new locations:", validationError)
          return NextResponse.json({ error: "Failed to validate locations" }, { status: 500 })
        }

        const validLocationIds = validLocations?.map((loc) => loc.id) || []

        // Handle each location assignment individually to avoid duplicate key errors
        for (const locationId of validLocationIds) {
          // Check if an assignment already exists (active or inactive)
          const { data: existingAssignment, error: checkError } = await supabase
            .from("user_location_assignments")
            .select("id, is_active")
            .eq("user_id", id)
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
              const { error: reactivateError } = await supabase
                .from("user_location_assignments")
                .update({
                  is_active: true,
                  assigned_until: null,
                  updated_at: new Date().toISOString(),
                })
                .eq("id", existingAssignment.id)

              if (reactivateError) {
                console.error("❌ [API] Error reactivating assignment:", reactivateError)
              }
            }
            // If already active, skip
          } else {
            // Create new assignment
            console.log("➕ [API] Creating new assignment for location:", locationId)
            const { error: createError } = await supabase.from("user_location_assignments").insert({
              user_id: id,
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
      }
    }

    // Get updated assignments with location details (if not admin with view_all_locations)
    if (!updatedProfile.view_all_locations) {
      const { data: updatedAssignments, error: assignmentError } = await supabase
        .from("user_location_assignments")
        .select("id, location_id, assigned_at, assigned_until, is_active")
        .eq("user_id", id)
        .eq("is_active", true)

      if (assignmentError) {
        console.error("❌ [API] Error fetching updated assignments:", assignmentError)
      } else if (updatedAssignments && updatedAssignments.length > 0) {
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
    }

    // Return updated user with assignments
    const completeUser = {
      ...updatedProfile,
      user_location_assignments: locationAssignments,
    }

    console.log("✅ [API] User updated successfully")
    return NextResponse.json({ success: true, user: completeUser })
  } catch (error) {
    console.error("❌ [API] Unexpected error in PUT /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log("🗑️ [API] DELETE /api/users - Deactivating user...")

    // Check admin access first
    const { hasAccess, error: accessError } = await checkAdminAccess(request)

    if (!hasAccess) {
      console.log("❌ [API] Access denied:", accessError)
      return NextResponse.json({ error: accessError }, { status: 403 })
    }

    const supabase = createServiceRoleClient()
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "User ID is required" }, { status: 400 })
    }

    console.log("📝 [API] Deactivating user:", id)

    // Step 1: Deactivate user profile
    const { data: deactivatedUser, error: profileError } = await supabase
      .from("user_profiles")
      .update({
        is_active: false,
        deactivated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (profileError) {
      console.error("❌ [API] Error deactivating user profile:", profileError)
      return NextResponse.json({ error: profileError.message }, { status: 500 })
    }

    // Step 2: End all active location assignments
    const { error: assignmentError } = await supabase
      .from("user_location_assignments")
      .update({
        is_active: false,
        assigned_until: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("user_id", id)
      .eq("is_active", true)

    if (assignmentError) {
      console.error("❌ [API] Error ending location assignments:", assignmentError)
    }

    // Step 3: Update auth user metadata to reflect deactivation
    try {
      await supabase.auth.admin.updateUserById(id, {
        user_metadata: {
          is_active: false,
          deactivated_at: new Date().toISOString(),
        },
      })
      console.log("✅ [API] Auth user metadata updated for deactivation")
    } catch (authUpdateError) {
      console.warn("⚠️ [API] Failed to update auth user for deactivation:", authUpdateError)
    }

    console.log("✅ [API] User deactivated successfully")
    return NextResponse.json({ success: true, message: "User deactivated successfully" })
  } catch (error) {
    console.error("❌ [API] Unexpected error in DELETE /api/users:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
