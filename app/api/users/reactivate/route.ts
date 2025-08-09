import { type NextRequest, NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase/service-role"
import { requireAdminApi } from "@/lib/api-auth"

export async function POST(request: NextRequest) {
  const access = await requireAdminApi(request)
  if (!access.ok) {
    return NextResponse.json({ error: access.error }, { status: access.status })
  }

  const supabase = createServiceRoleClient()
  const { userId, location_ids = [] } = await request.json()

  if (!userId) {
    return NextResponse.json({ error: "User ID is required" }, { status: 400 })
  }

  // Reactivate user profile
  const { data: reactivatedUser, error: profileError } = await supabase
    .from("user_profiles")
    .update({
      is_active: true,
      reactivated_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      deactivated_at: null,
      deactivated_by: null,
    })
    .eq("id", userId)
    .select()
    .single()

  if (profileError || !reactivatedUser) {
    return NextResponse.json({ error: profileError?.message || "Failed to reactivate user" }, { status: 500 })
  }

  // Create or reactivate location assignments (skip for admins)
  let locationAssignments: any[] = []
  if (Array.isArray(location_ids) && location_ids.length > 0 && reactivatedUser.role !== "admin") {
    const { data: validLocations, error: locationValidationError } = await supabase
      .from("locations")
      .select("id, name")
      .in("id", location_ids)
      .eq("is_active", true)

    if (locationValidationError) {
      return NextResponse.json({ error: "Failed to validate locations" }, { status: 500 })
    }

    const validLocationIds = (validLocations || []).map((l) => l.id)
    const invalidLocationIds = location_ids.filter((id: string) => !validLocationIds.includes(id))
    if (invalidLocationIds.length > 0) {
      return NextResponse.json({ error: `Invalid location IDs: ${invalidLocationIds.join(", ")}` }, { status: 400 })
    }

    for (const locationId of validLocationIds) {
      const { data: existing, error: checkError } = await supabase
        .from("user_location_assignments")
        .select("id, is_active")
        .eq("user_id", userId)
        .eq("location_id", locationId)
        .maybeSingle()
      if (checkError) continue

      if (existing) {
        if (!existing.is_active) {
          await supabase
            .from("user_location_assignments")
            .update({
              is_active: true,
              assigned_until: null,
              updated_at: new Date().toISOString(),
            })
            .eq("id", existing.id)
        }
      } else {
        await supabase.from("user_location_assignments").insert({
          user_id: userId,
          location_id: locationId,
          assigned_at: new Date().toISOString(),
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        })
      }
    }

    const { data: updatedAssignments } = await supabase
      .from("user_location_assignments")
      .select("id, location_id, assigned_at, assigned_until, is_active")
      .eq("user_id", userId)
      .eq("is_active", true)

    if (updatedAssignments && updatedAssignments.length > 0) {
      const ids = updatedAssignments.map((a) => a.location_id)
      const { data: details } = await supabase
        .from("locations")
        .select("id, name, slug, city, state, is_active")
        .in("id", ids)
      locationAssignments =
        updatedAssignments.map((a) => {
          const loc = details?.find((d) => d.id === a.location_id)
          return { ...a, locations: loc || null }
        }) || updatedAssignments
    }
  }

  // Update auth user metadata (best-effort)
  try {
    await supabase.auth.admin.updateUserById(userId, {
      user_metadata: {
        is_active: true,
        reactivated_at: new Date().toISOString(),
      },
    })
  } catch {
    // no-op
  }

  const completeUser = {
    ...reactivatedUser,
    user_location_assignments: locationAssignments,
  }

  return NextResponse.json({ success: true, user: completeUser }, { status: 200 })
}
