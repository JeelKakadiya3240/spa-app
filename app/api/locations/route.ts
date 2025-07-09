import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

// Create a server-side Supabase client with service role key
function createServerClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
  const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!

  return createClient(supabaseUrl, supabaseServiceKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

export async function GET() {
  try {
    console.log("🔍 [API] GET /api/locations called")

    const supabase = createServerClient()

    // Get all active locations
    const { data: locations, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

    if (error) {
      console.error("❌ [API] Error fetching locations:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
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
    console.log("🔍 [API] POST /api/locations called")

    const body = await request.json()
    const { name, address, city, state, zip_code, phone, email } = body

    if (!name || !city || !state) {
      return NextResponse.json({ error: "Name, city, and state are required" }, { status: 400 })
    }

    const supabase = createServerClient()

    const { data: location, error } = await supabase
      .from("locations")
      .insert({
        name,
        address,
        city,
        state,
        zip_code,
        phone,
        email,
        is_active: true,
      })
      .select()
      .single()

    if (error) {
      console.error("❌ [API] Location creation failed:", error)
      return NextResponse.json({ error: `Failed to create location: ${error.message}` }, { status: 400 })
    }

    console.log("✅ [API] Location created successfully:", location.id)
    return NextResponse.json({
      message: "Location created successfully",
      location,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in POST /api/locations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    console.log("🔍 [API] PUT /api/locations called")

    const body = await request.json()
    const { id, name, address, city, state, zip_code, phone, email, is_active } = body

    if (!id) {
      return NextResponse.json({ error: "Location ID is required" }, { status: 400 })
    }

    const supabase = createServerClient()

    const updateData: any = {}
    if (name !== undefined) updateData.name = name
    if (address !== undefined) updateData.address = address
    if (city !== undefined) updateData.city = city
    if (state !== undefined) updateData.state = state
    if (zip_code !== undefined) updateData.zip_code = zip_code
    if (phone !== undefined) updateData.phone = phone
    if (email !== undefined) updateData.email = email
    if (is_active !== undefined) updateData.is_active = is_active

    const { data: location, error } = await supabase.from("locations").update(updateData).eq("id", id).select().single()

    if (error) {
      console.error("❌ [API] Location update failed:", error)
      return NextResponse.json({ error: `Failed to update location: ${error.message}` }, { status: 400 })
    }

    console.log("✅ [API] Location updated successfully:", location.id)
    return NextResponse.json({
      message: "Location updated successfully",
      location,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in PUT /api/locations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    console.log("🔍 [API] DELETE /api/locations called")

    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Location ID is required" }, { status: 400 })
    }

    const supabase = createServerClient()

    // Soft delete by setting is_active to false
    const { data: location, error } = await supabase
      .from("locations")
      .update({ is_active: false })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("❌ [API] Location deactivation failed:", error)
      return NextResponse.json({ error: `Failed to deactivate location: ${error.message}` }, { status: 400 })
    }

    console.log("✅ [API] Location deactivated successfully:", location.id)
    return NextResponse.json({
      message: "Location deactivated successfully",
      location,
    })
  } catch (error) {
    console.error("❌ [API] Unexpected error in DELETE /api/locations:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
