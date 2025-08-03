import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 [DEBUG] Locations API called")
    console.log("🔍 [DEBUG] Supabase URL:", process.env.NEXT_PUBLIC_SUPABASE_URL)
    console.log("🔍 [DEBUG] Service Role Key:", process.env.SUPABASE_SERVICE_ROLE_KEY ? "✅ Set" : "❌ Missing")

    const { data: locations, error } = await supabase
      .from("locations")
      .select(`
        id,
        name,
        slug,
        address,
        city,
        state,
        zip_code,
        phone,
        email,
        description,
        is_active,
        created_at,
        updated_at
      `)
      .eq("is_active", true)
      .order("name")

    if (error) {
      console.error("❌ [DEBUG] Supabase error:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to fetch locations",
          details: error.message,
          supabase_error: error,
        },
        { status: 500 },
      )
    }

    console.log("✅ [DEBUG] Locations fetched successfully:", locations?.length || 0)

    return NextResponse.json({
      success: true,
      locations: locations || [],
      count: locations?.length || 0,
    })
  } catch (error) {
    console.error("❌ [DEBUG] Locations API error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, slug, address, city, state, zip_code, phone, email, description } = body

    if (!name || !city || !state) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required fields",
          required: ["name", "city", "state"],
        },
        { status: 400 },
      )
    }

    const { data: location, error } = await supabase
      .from("locations")
      .insert({
        name,
        slug: slug || name.toLowerCase().replace(/\s+/g, "-"),
        address,
        city,
        state,
        zip_code,
        phone,
        email,
        description,
        is_active: true,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    if (error) {
      console.error("Error creating location:", error)
      return NextResponse.json(
        {
          success: false,
          error: "Failed to create location",
          details: error.message,
        },
        { status: 500 },
      )
    }

    return NextResponse.json({
      success: true,
      location,
    })
  } catch (error) {
    console.error("Location creation error:", error)
    return NextResponse.json(
      {
        success: false,
        error: "Internal server error",
        details: error instanceof Error ? error.message : "Unknown error",
      },
      { status: 500 },
    )
  }
}
