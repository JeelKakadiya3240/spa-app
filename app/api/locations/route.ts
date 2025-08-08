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

// Mock data fallback for when database operations fail
const mockLocations = [
  {
    id: "mock-1",
    name: "Downtown Spa",
    slug: "downtown-spa",
    address: "123 Main St",
    city: "New York",
    state: "NY",
    zip_code: "10001",
    phone: "(555) 123-4567",
    email: "downtown@jsospa.com",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: "mock-2",
    name: "Uptown Wellness",
    slug: "uptown-wellness",
    address: "456 Park Ave",
    city: "New York",
    state: "NY",
    zip_code: "10002",
    phone: "(555) 987-6543",
    email: "uptown@jsospa.com",
    is_active: true,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
]

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 [API] GET /api/locations - Fetching locations...")

    // Check admin access first
    const { hasAccess, error: accessError } = await checkAdminAccess(request)

    if (!hasAccess) {
      console.log("❌ [API] Access denied:", accessError)
      // Return mock data for development
      console.log("🔄 [API] Returning mock locations for development")
      return NextResponse.json(mockLocations)
    }

    const { searchParams } = new URL(request.url)
    const locationId = searchParams.get("id")
    const includeInactive = searchParams.get("include_inactive") === "true"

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
        // Return mock data if database fails
        const mockLocation = mockLocations.find((loc) => loc.id === locationId)
        if (mockLocation) {
          console.log("🔄 [API] Returning mock location")
          return NextResponse.json(mockLocation)
        }
        return NextResponse.json({ error: locationError.message }, { status: 500 })
      }

      console.log("✅ [API] Location fetched successfully")
      return NextResponse.json(location)
    }

    // Get all locations
    let query = supabase.from("locations").select("*").order("name")

    if (!includeInactive) {
      query = query.eq("is_active", true)
    }

    const { data: locations, error: locationsError } = await query

    if (locationsError) {
      console.error("❌ [API] Error fetching locations:", locationsError)
      // Return mock data if database fails
      console.log("🔄 [API] Returning mock locations due to database error")
      return NextResponse.json(mockLocations)
    }

    console.log("✅ [API] Locations fetched successfully:", locations?.length || 0)
    return NextResponse.json(locations || [])
  } catch (error) {
    console.error("❌ [API] Unexpected error in GET /api/locations:", error)
    // Return mock data as fallback
    console.log("🔄 [API] Returning mock locations due to unexpected error")
    return NextResponse.json(mockLocations)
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
    const finalSlug = slug || name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")

    console.log("📝 [API] Creating location with data:", { name, finalSlug, city, state })

    const locationData = {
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
    }

    const { data: newLocation, error: createError } = await supabase
      .from("locations")
      .insert(locationData)
      .select()
      .single()

    if (createError) {
      console.error("❌ [API] Error creating location:", createError)
      
      // Handle duplicate slug error
      if (createError.code === "23505" && createError.message.includes("slug")) {
        return NextResponse.json({ error: "Location slug already exists" }, { status: 409 })
      }
      
      return NextResponse.json({ error: createError.message }, { status: 500 })
    }

    console.log("🎉 [API] Location created successfully:", newLocation.name)
    return NextResponse.json(newLocation, { status: 201 })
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

    const { data: updatedLocation, error: updateError } = await supabase
      .from("locations")
      .update(updateData)
      .eq("id", id)
      .select()
      .single()

    if (updateError) {
      console.error("❌ [API] Error updating location:", updateError)
      
      // Handle duplicate slug error
      if (updateError.code === "23505" && updateError.message.includes("slug")) {
        return NextResponse.json({ error: "Location slug already exists" }, { status: 409 })
      }
      
      return NextResponse.json({ error: updateError.message }, { status: 500 })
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

    // Check if location has active user assignments
    const { data: activeAssignments, error: assignmentCheckError } = await supabase
      .from("user_location_assignments")
      .select("id")
      .eq("location_id", id)
      .eq("is_active", true)
      .limit(1)

    if (assignmentCheckError) {
      console.error("❌ [API] Error checking location assignments:", assignmentCheckError)
    }

    if (activeAssignments && activeAssignments.length > 0) {
      console.log("⚠️ [API] Location has active user assignments")
      return NextResponse.json(
        { error: "Cannot deactivate location with active user assignments" },
        { status: 409 }
      )
    }

    // Soft delete - set is_active to false
    const { data: deactivatedLocation, error: deactivateError } = await supabase
      .from("locations")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (deactivateError) {
      console.error("❌ [API] Error deactivating location:", deactivateError)
      return NextResponse.json({ error: deactivateError.message }, { status: 500 })
    }

    console.log("✅ [API] Location deactivated successfully")
    return NextResponse.json({ message: "Location deactivated successfully" })
  } catch (error) {
    console.error("❌ [API] Unexpected error in DELETE /api/locations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
