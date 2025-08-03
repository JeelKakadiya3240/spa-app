import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const category = searchParams.get("category")
    const minPrice = searchParams.get("minPrice")
    const maxPrice = searchParams.get("maxPrice")
    const minDuration = searchParams.get("minDuration")
    const maxDuration = searchParams.get("maxDuration")
    const consentRequired = searchParams.get("consentRequired")
    const active = searchParams.get("active")

    let query = supabaseAdmin.from("treatments").select("*").order("name", { ascending: true })

    // Apply filters
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    if (category) {
      query = query.eq("category", category)
    }

    if (minPrice) {
      query = query.gte("base_price", Number.parseFloat(minPrice))
    }

    if (maxPrice) {
      query = query.lte("base_price", Number.parseFloat(maxPrice))
    }

    if (minDuration) {
      query = query.gte("duration", Number.parseInt(minDuration))
    }

    if (maxDuration) {
      query = query.lte("duration", Number.parseInt(maxDuration))
    }

    if (consentRequired !== null && consentRequired !== undefined) {
      query = query.eq("consent_required", consentRequired === "true")
    }

    if (active !== null && active !== undefined) {
      query = query.eq("is_active", active === "true")
    }

    const { data: treatments, error } = await query

    if (error) {
      console.error("Error fetching treatments:", error)
      return NextResponse.json({ error: "Failed to fetch treatments", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: treatments || [],
      count: treatments?.length || 0,
    })
  } catch (error) {
    console.error("Unexpected error in treatments API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    const treatmentData = {
      name: body.name,
      description: body.description,
      duration: Number.parseInt(body.duration),
      base_price: Number.parseFloat(body.base_price),
      category: body.category,
      treatment_categories: body.treatment_categories, // UUID field
      consent_required: body.consent_required || false,
      consent_text: body.consent_text,
      is_active: body.is_active !== false, // Default to true
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }

    const { data: treatment, error } = await supabaseAdmin.from("treatments").insert([treatmentData]).select().single()

    if (error) {
      console.error("Error creating treatment:", error)
      return NextResponse.json({ error: "Failed to create treatment", details: error.message }, { status: 500 })
    }

    return NextResponse.json(
      {
        success: true,
        data: treatment,
      },
      { status: 201 },
    )
  } catch (error) {
    console.error("Unexpected error creating treatment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, ...updateData } = body

    if (!id) {
      return NextResponse.json({ error: "Treatment ID is required" }, { status: 400 })
    }

    const treatmentData = {
      ...updateData,
      updated_at: new Date().toISOString(),
    }

    // Convert numeric fields if they exist
    if (treatmentData.duration) {
      treatmentData.duration = Number.parseInt(treatmentData.duration)
    }
    if (treatmentData.base_price) {
      treatmentData.base_price = Number.parseFloat(treatmentData.base_price)
    }

    const { data: treatment, error } = await supabaseAdmin
      .from("treatments")
      .update(treatmentData)
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating treatment:", error)
      return NextResponse.json({ error: "Failed to update treatment", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      data: treatment,
    })
  } catch (error) {
    console.error("Unexpected error updating treatment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Treatment ID is required" }, { status: 400 })
    }

    // Soft delete by setting is_active to false
    const { data: treatment, error } = await supabaseAdmin
      .from("treatments")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting treatment:", error)
      return NextResponse.json({ error: "Failed to delete treatment", details: error.message }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Treatment deleted successfully",
      data: treatment,
    })
  } catch (error) {
    console.error("Unexpected error deleting treatment:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
