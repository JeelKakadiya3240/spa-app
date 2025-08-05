import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const active = searchParams.get("active")
    const search = searchParams.get("search")
    const treatmentId = searchParams.get("treatment_id")

    let query = supabase.from("treatment_addons").select("*")

    // Filter by active status
    if (active === "true") {
      query = query.eq("is_active", true)
    } else if (active === "false") {
      query = query.eq("is_active", false)
    }

    // Filter by treatment ID
    if (treatmentId) {
      query = query.or(`treatment_id.eq.${treatmentId},treatment_id.is.null`)
    }

    // Search functionality
    if (search) {
      query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`)
    }

    // Order by name
    query = query.order("name")

    const { data, error } = await query

    if (error) {
      console.error("Error fetching treatment addons:", error)
      return NextResponse.json({ error: "Failed to fetch treatment addons" }, { status: 500 })
    }

    return NextResponse.json({ addons: data })
  } catch (error) {
    console.error("Error in GET /api/treatment-addons:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      name,
      description,
      base_price,
      duration = 0,
      treatment_id,
      is_active = true,
      consent_required = false,
      consent_text,
    } = body

    // Validation
    if (!name || !name.trim()) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    if (base_price === undefined || base_price < 0) {
      return NextResponse.json({ error: "Valid base price is required" }, { status: 400 })
    }

    if (duration < 0) {
      return NextResponse.json({ error: "Duration cannot be negative" }, { status: 400 })
    }

    if (consent_required && (!consent_text || !consent_text.trim())) {
      return NextResponse.json({ error: "Consent text is required when consent is required" }, { status: 400 })
    }

    const { data, error } = await supabase
      .from("treatment_addons")
      .insert([
        {
          name: name.trim(),
          description: description?.trim() || null,
          base_price,
          duration,
          treatment_id: treatment_id || null,
          is_active,
          consent_required,
          consent_text: consent_text?.trim() || null,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating treatment addon:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Treatment addon with this name already exists" }, { status: 409 })
      }
      return NextResponse.json({ error: "Failed to create treatment addon" }, { status: 500 })
    }

    return NextResponse.json({ addon: data }, { status: 201 })
  } catch (error) {
    console.error("Error in POST /api/treatment-addons:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
