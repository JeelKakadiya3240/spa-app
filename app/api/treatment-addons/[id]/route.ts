import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params

    const { data, error } = await supabase.from("treatment_addons").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "Treatment addon not found" }, { status: 404 })
      }
      console.error("Error fetching treatment addon:", error)
      return NextResponse.json({ error: "Failed to fetch treatment addon" }, { status: 500 })
    }

    return NextResponse.json({ addon: data })
  } catch (error) {
    console.error("Error in GET /api/treatment-addons/[id]:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const body = await request.json()
    const { name, description, base_price, duration, treatment_id, is_active, consent_required, consent_text } = body

    // Validation
    if (name !== undefined && (!name || !name.trim())) {
      return NextResponse.json({ error: "Name cannot be empty" }, { status: 400 })
    }

    if (base_price !== undefined && base_price < 0) {
      return NextResponse.json({ error: "Base price cannot be negative" }, { status: 400 })
    }

    if (duration !== undefined && duration < 0) {
      return NextResponse.json({ error: "Duration cannot be negative" }, { status: 400 })
    }

    if (consent_required && (!consent_text || !consent_text.trim())) {
      return NextResponse.json({ error: "Consent text is required when consent is required" }, { status: 400 })
    }

    const updateData: any = {
      updated_at: new Date().toISOString(),
    }

    if (name !== undefined) updateData.name = name.trim()
    if (description !== undefined) updateData.description = description?.trim() || null
    if (base_price !== undefined) updateData.base_price = base_price
    if (duration !== undefined) updateData.duration = duration
    if (treatment_id !== undefined) updateData.treatment_id = treatment_id || null
    if (is_active !== undefined) updateData.is_active = is_active
    if (consent_required !== undefined) updateData.consent_required = consent_required
    if (consent_text !== undefined) updateData.consent_text = consent_text?.trim() || null

    const { data, error } = await supabase.from("treatment_addons").update(updateData).eq("id", id).select().single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "Treatment addon not found" }, { status: 404 })
      }
      console.error("Error updating treatment addon:", error)
      return NextResponse.json({ error: "Failed to update treatment addon" }, { status: 500 })
    }

    return NextResponse.json({ addon: data })
  } catch (error) {
    console.error("Error in PUT /api/treatment-addons/[id]:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const { searchParams } = new URL(request.url)
    const hard = searchParams.get("hard") === "true"

    if (hard) {
      // Hard delete - permanently remove from database
      const { error } = await supabase.from("treatment_addons").delete().eq("id", id)

      if (error) {
        console.error("Error hard deleting treatment addon:", error)
        return NextResponse.json({ error: "Failed to delete treatment addon" }, { status: 500 })
      }
    } else {
      // Soft delete - set is_active to false
      const { data, error } = await supabase
        .from("treatment_addons")
        .update({
          is_active: false,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .select()
        .single()

      if (error) {
        if (error.code === "PGRST116") {
          return NextResponse.json({ error: "Treatment addon not found" }, { status: 404 })
        }
        console.error("Error soft deleting treatment addon:", error)
        return NextResponse.json({ error: "Failed to delete treatment addon" }, { status: 500 })
      }

      return NextResponse.json({ addon: data })
    }

    return NextResponse.json({ success: true })
  } catch (error) {
    console.error("Error in DELETE /api/treatment-addons/[id]:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
