import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL!
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!
const supabase = createClient(supabaseUrl, supabaseServiceKey)

export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params

    if (!id) {
      return NextResponse.json({ error: "Add-on ID is required" }, { status: 400 })
    }

    const { data, error } = await supabase.from("treatment_addons").select("*").eq("id", id).single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json({ error: "Treatment add-on not found" }, { status: 404 })
      }
      console.error("Error fetching treatment addon:", error)
      return NextResponse.json({ error: "Failed to fetch treatment add-on" }, { status: 500 })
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

    if (!id) {
      return NextResponse.json({ error: "Add-on ID is required" }, { status: 400 })
    }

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

    // Check if addon exists
    const { data: existingAddon, error: fetchError } = await supabase
      .from("treatment_addons")
      .select("id")
      .eq("id", id)
      .single()

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        return NextResponse.json({ error: "Treatment add-on not found" }, { status: 404 })
      }
      console.error("Error checking addon existence:", fetchError)
      return NextResponse.json({ error: "Failed to verify add-on" }, { status: 500 })
    }

    // Update the addon
    const { data, error } = await supabase
      .from("treatment_addons")
      .update({
        name: name.trim(),
        description: description?.trim() || null,
        base_price,
        duration,
        treatment_id: treatment_id || null,
        is_active,
        consent_required,
        consent_text: consent_text?.trim() || null,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error updating treatment addon:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Treatment add-on with this name already exists" }, { status: 409 })
      }
      if (error.code === "23503") {
        return NextResponse.json({ error: "Invalid treatment reference" }, { status: 400 })
      }
      return NextResponse.json({ error: "Failed to update treatment add-on" }, { status: 500 })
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

    if (!id) {
      return NextResponse.json({ error: "Add-on ID is required" }, { status: 400 })
    }

    // Check if addon exists
    const { data: existingAddon, error: fetchError } = await supabase
      .from("treatment_addons")
      .select("id, name")
      .eq("id", id)
      .single()

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        return NextResponse.json({ error: "Treatment add-on not found" }, { status: 404 })
      }
      console.error("Error checking addon existence:", fetchError)
      return NextResponse.json({ error: "Failed to verify add-on" }, { status: 500 })
    }

    if (hard) {
      // Hard delete - permanently remove from database
      const { error } = await supabase.from("treatment_addons").delete().eq("id", id)

      if (error) {
        console.error("Error hard deleting treatment addon:", error)
        return NextResponse.json({ error: "Failed to delete treatment add-on" }, { status: 500 })
      }

      return NextResponse.json({
        message: "Treatment add-on permanently deleted",
        addon: existingAddon,
      })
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
        console.error("Error soft deleting treatment addon:", error)
        return NextResponse.json({ error: "Failed to delete treatment add-on" }, { status: 500 })
      }

      return NextResponse.json({
        message: "Treatment add-on deactivated",
        addon: data,
      })
    }
  } catch (error) {
    console.error("Error in DELETE /api/treatment-addons/[id]:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PATCH(request: NextRequest, { params }: { params: { id: string } }) {
  try {
    const { id } = params
    const body = await request.json()

    if (!id) {
      return NextResponse.json({ error: "Add-on ID is required" }, { status: 400 })
    }

    const { action, ...updateData } = body

    // Check if addon exists
    const { data: existingAddon, error: fetchError } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("id", id)
      .single()

    if (fetchError) {
      if (fetchError.code === "PGRST116") {
        return NextResponse.json({ error: "Treatment add-on not found" }, { status: 404 })
      }
      console.error("Error checking addon existence:", fetchError)
      return NextResponse.json({ error: "Failed to verify add-on" }, { status: 500 })
    }

    let updatePayload: any = {
      updated_at: new Date().toISOString(),
    }

    // Handle specific actions
    switch (action) {
      case "toggle_status":
        updatePayload.is_active = !existingAddon.is_active
        break
      case "activate":
        updatePayload.is_active = true
        break
      case "deactivate":
        updatePayload.is_active = false
        break
      default:
        // Regular partial update
        updatePayload = { ...updatePayload, ...updateData }
        break
    }

    // Validate consent requirements
    if (updatePayload.consent_required && !updatePayload.consent_text && !existingAddon.consent_text) {
      return NextResponse.json({ error: "Consent text is required when consent is required" }, { status: 400 })
    }

    const { data, error } = await supabase.from("treatment_addons").update(updatePayload).eq("id", id).select().single()

    if (error) {
      console.error("Error updating treatment addon:", error)
      if (error.code === "23505") {
        return NextResponse.json({ error: "Treatment add-on with this name already exists" }, { status: 409 })
      }
      if (error.code === "23503") {
        return NextResponse.json({ error: "Invalid treatment reference" }, { status: 400 })
      }
      return NextResponse.json({ error: "Failed to update treatment add-on" }, { status: 500 })
    }

    return NextResponse.json({
      addon: data,
      message: action ? `Add-on ${action.replace("_", " ")} successful` : "Add-on updated successfully",
    })
  } catch (error) {
    console.error("Error in PATCH /api/treatment-addons/[id]:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
