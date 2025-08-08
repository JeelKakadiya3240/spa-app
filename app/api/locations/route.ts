import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

// Helper function to check authentication
async function checkAuthentication(request: NextRequest) {
  try {
    const authHeader = request.headers.get("authorization")
    if (!authHeader?.startsWith("Bearer ")) {
      return { isAuthenticated: false, error: "No authorization token" }
    }

    const token = authHeader.substring(7)

    // Verify the JWT token and get user
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser(token)

    if (userError || !user) {
      return { isAuthenticated: false, error: "Invalid token" }
    }

    // Get user profile
    const { data: profile, error: profileError } = await supabase
      .from("user_profiles")
      .select("role, is_active")
      .eq("id", user.id)
      .single()

    if (profileError || !profile) {
      return { isAuthenticated: false, error: "User profile not found" }
    }

    if (!profile.is_active) {
      return { isAuthenticated: false, error: "User account is inactive" }
    }

    return { isAuthenticated: true, userId: user.id, userRole: profile.role }
  } catch (error) {
    return { isAuthenticated: false, error: "Authentication verification failed" }
  }
}

// Helper function to check admin access
async function checkAdminAccess(request: NextRequest) {
  const authResult = await checkAuthentication(request)
  if (!authResult.isAuthenticated) {
    return { hasAccess: false, error: authResult.error }
  }

  if (authResult.userRole !== "admin") {
    return { hasAccess: false, error: "Admin access required" }
  }

  return { hasAccess: true, userId: authResult.userId }
}

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 [API] GET /api/locations - Fetching locations...")

    // Check authentication first
    const { isAuthenticated, error: authError } = await checkAuthentication(request)

    if (!isAuthenticated) {
      console.log("❌ [API] Authentication failed:", authError)
      return NextResponse.json({ error: authError }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("id")
    const includeInactive = searchParams.get("includeInactive") === "true"

    if (locationId) {
      // Get specific location
      console.log("🔍 [API] Fetching specific location:", locationId)

      const { data: location, error: locationError } = await supabase
        .from("locations")
        .select("*")
        .eq("id", locationId)
        .single()

      if (locationError) {
        console.error("❌ [API] Error fetching location:", locationError)
        if (locationError.code === "PGRST116") {
          return NextResponse.json({ error: "Location not found" }, { status: 404 })
        }
        return NextResponse.json({ error: locationError.message }, { status: 500 })
      }

      console.log("✅ [API] Location fetched successfully")
      return NextResponse.json(location)
    }

    // Get all locations
    let query = supabase.from("locations").select("*").order("name")

    // Filter by active status unless including inactive
    if (!includeInactive) {
      query = query.eq("is_active", true)
    }

    const { data: locations, error: locationsError } = await query

    if (locationsError) {
      console.error("❌ [API] Error fetching locations:", locationsError)
      
      // Provide fallback mock data if database fails
      const mockLocations = [
        {
          id: "mock-1",
          name: "Downtown Spa",
          slug: "downtown-spa",
          address: "123 Main St",
          city: "Downtown",
          state: "CA",
          zip_code: "90210",
          phone: "(555) 123-4567",
          email: "downtown@spa.com",
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        {
          id: "mock-2",
          name: "Westside Wellness",
          slug: "westside-wellness",
          address: "456 Oak Ave",
          city: "Westside",
          state: "CA",
          zip_code: "90211",
          phone: "(555) 234-5678",
          email: "westside@spa.com",
          is_active: true,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
      ]

      console.log("⚠️ [API] Using mock locations data due to database error")
      return NextResponse.json(mockLocations)
    }

    console.log("✅ [API] Locations fetched successfully:", locations?.length || 0)
    return NextResponse.json(locations || [])
  } catch (error) {
    console.error("❌ [API] Unexpected error in GET /api/locations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log("➕ [API] POST /api/locations - Creating location...")

    // Check admin access first
    const { hasAccess, error: accessError } = await checkAdminAccess(request)

    if (!hasAccess) {
      console.log("❌ [API] Access denied:", accessError)
      return NextResponse.json({ error: accessError }, { status: 403 })
    }

    const body = await request.json()
    const { name, slug, address, city, state, zip_code, phone, email } = body

    // Validate required fields
    if (!name || !city || !state) {
      return NextResponse.json(
        { error: "Missing required fields: name, city, state" },
        { status: 400 }
      )
    }

    // Generate slug if not provided
    const finalSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)/g, '')

    console.log("📝 [API] Creating location with data:", { name, slug: finalSlug, city, state })

    const { data: location, error: locationError } = await supabase
      .from("locations")
      .insert({
        name,
        slug: finalSlug,
        address: address || null,
        city,
        state,
        zip_code: zip_code || null,
        phone: phone || null,
        email: email || null,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (locationError) {
      console.error("❌ [API] Error creating location:", locationError)
      if (locationError.code === "23505") {
        return NextResponse.json({ error: "Location with this name or slug already exists" }, { status: 409 })
      }
      return NextResponse.json({ error: locationError.message }, { status: 500 })
    }

    console.log("🎉 [API] Location created successfully:", location.id)
    return NextResponse.json(location, { status: 201 })
  } catch (error) {
    console.error("❌ [API] Unexpected error in POST /api/locations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log("✏️ [API] PUT /api/locations - Updating location...")

    // Check admin access first
    const { hasAccess, error: accessError } = await checkAdminAccess(request)

    if (!hasAccess) {
      console.log("❌ [API] Access denied:", accessError)
      return NextResponse.json({ error: accessError }, { status: 403 })
    }

    const body = await request.json()
    const { id, name, slug, address, city, state, zip_code, phone, email, is_active } = body

    if (!id) {
      return NextResponse.json({ error: "Location ID is required" }, { status: 400 })
    }

    console.log("📝 [API] Updating location:", { id, name, city, state })

    // Prepare update data
    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (name !== undefined) updateData.name = name
    if (slug !== undefined) updateData.slug = slug
    if (address !== undefined) updateData.address = address
    if (city !== undefined) updateData.city = city
    if (state !== undefined) updateData.state = state
    if (zip_code !== undefined) updateData.zip_code = zip_code
    if (phone !== undefined) updateData.phone = phone
    if (email !== undefined) updateData.email = email
    if (is_active !== undefined) updateData.is_active = is_active

    const { data: updatedLocation, error: locationError } = await supabase
      .from("locations")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (locationError) {
      console.error("❌ [API] Error updating location:", locationError)
      if (locationError.code === "PGRST116") {
        return NextResponse.json({ error: "Location not found" }, { status: 404 })
      }
      if (locationError.code === "23505") {
        return NextResponse.json({ error: "Location with this name or slug already exists" }, { status: 409 })
      }
      return NextResponse.json({ error: locationError.message }, { status: 500 })
    }

    console.log("✅ [API] Location updated successfully")
    return NextResponse.json(updatedLocation)
  } catch (error) {
    console.error("❌ [API] Unexpected error in PUT /api/locations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log("🗑️ [API] DELETE /api/locations - Deactivating location...")

    // Check admin access first
    const { hasAccess, error: accessError } = await checkAdminAccess(request)

    if (!hasAccess) {
      console.log("❌ [API] Access denied:", accessError)
      return NextResponse.json({ error: accessError }, { status: 403 })
    }

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Location ID is required" }, { status: 400 })
    }

    console.log("📝 [API] Deactivating location:", id)

    // Soft delete by setting is_active to false
    const { data: deactivatedLocation, error: locationError } = await supabase
      .from("locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (locationError) {
      console.error("❌ [API] Error deactivating location:", locationError)
      if (locationError.code === "PGRST116") {
        return NextResponse.json({ error: "Location not found" }, { status: 404 })
      }
      return NextResponse.json({ error: locationError.message }, { status: 500 })
    }

    // Also deactivate any active user assignments to this location
    const { error: assignmentError } = await supabase
      .from("user_location_assignments")
      .update({
        is_active: false,
        assigned_until: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq("location_id", id)
      .eq("is_active", true)

    if (assignmentError) {
      console.error("❌ [API] Error deactivating location assignments:", assignmentError)
    }

    console.log("✅ [API] Location deactivated successfully")
    return NextResponse.json({ message: "Location deactivated successfully" })
  } catch (error) {
    console.error("❌ [API] Unexpected error in DELETE /api/locations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
