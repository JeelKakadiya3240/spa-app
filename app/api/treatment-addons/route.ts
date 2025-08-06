import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const status = searchParams.get("status")
    const limit = parseInt(searchParams.get("limit") || "100")
    const offset = parseInt(searchParams.get("offset") || "0")

    let query = supabase
      .from("treatment_addons")
      .select("*")
      .order("created_at", { ascending: false })

    // Apply search filter
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    // Apply status filter
    if (status === "active") {
      query = query.eq("is_active", true)
    } else if (status === "inactive") {
      query = query.eq("is_active", false)
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data, error } = await query

    if (error) throw error

    return NextResponse.json(data || [])
  } catch (error) {
    console.error("Error fetching treatment addons:", error)
    return NextResponse.json(
      { error: "Failed to fetch treatment addons" },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()

    // Validate required fields
    if (!body.name?.trim()) {
      return NextResponse.json(
        { error: "Name is required" },
        { status: 400 }
      )
    }

    if (!body.description?.trim()) {
      return NextResponse.json(
        { error: "Description is required" },
        { status: 400 }
      )
    }

    if (body.base_price <= 0) {
      return NextResponse.json(
        { error: "Price must be greater than 0" },
        { status: 400 }
      )
    }

    if (body.consent_required && !body.consent_text?.trim()) {
      return NextResponse.json(
        { error: "Consent text is required when consent is required" },
        { status: 400 }
      )
    }

    const addonData = {
      name: body.name.trim(),
      description: body.description.trim(),
      base_price: parseFloat(body.base_price),
      duration: parseInt(body.duration) || 0,
      treatment_id: body.treatment_id || null,
      consent_required: Boolean(body.consent_required),
      consent_text: body.consent_required ? body.consent_text?.trim() : null,
      is_active: body.is_active !== false, // Default to true
    }

    const { data, error } = await supabase
      .from("treatment_addons")
      .insert([addonData])
      .select()
      .single()

    if (error) throw error

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error("Error creating treatment addon:", error)
    return NextResponse.json(
      { error: "Failed to create treatment addon" },
      { status: 500 }
    )
  }
}
