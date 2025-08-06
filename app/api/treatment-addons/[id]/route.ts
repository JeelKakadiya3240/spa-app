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

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { data, error } = await supabase
      .from("treatment_addons")
      .select("*")
      .eq("id", params.id)
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json(
          { error: "Treatment addon not found" },
          { status: 404 }
        )
      }
      throw error
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error fetching treatment addon:", error)
    return NextResponse.json(
      { error: "Failed to fetch treatment addon" },
      { status: 500 }
    )
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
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

    const updateData = {
      name: body.name.trim(),
      description: body.description.trim(),
      base_price: parseFloat(body.base_price),
      duration: parseInt(body.duration) || 0,
      consent_required: Boolean(body.consent_required),
      consent_text: body.consent_required ? body.consent_text?.trim() : null,
      is_active: Boolean(body.is_active),
      updated_at: new Date().toISOString(),
    }

    const { data, error } = await supabase
      .from("treatment_addons")
      .update(updateData)
      .eq("id", params.id)
      .select()
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json(
          { error: "Treatment addon not found" },
          { status: 404 }
        )
      }
      throw error
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error updating treatment addon:", error)
    return NextResponse.json(
      { error: "Failed to update treatment addon" },
      { status: 500 }
    )
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const url = new URL(request.url)
    const hardDelete = url.searchParams.get("hard") === "true"

    if (hardDelete) {
      // Hard delete - permanently remove the record
      const { error } = await supabase
        .from("treatment_addons")
        .delete()
        .eq("id", params.id)

      if (error) throw error

      return NextResponse.json({ message: "Treatment addon permanently deleted" })
    } else {
      // Soft delete - set is_active to false
      const { data, error } = await supabase
        .from("treatment_addons")
        .update({ 
          is_active: false,
          updated_at: new Date().toISOString()
        })
        .eq("id", params.id)
        .select()
        .single()

      if (error) {
        if (error.code === "PGRST116") {
          return NextResponse.json(
            { error: "Treatment addon not found" },
            { status: 404 }
          )
        }
        throw error
      }

      return NextResponse.json(data)
    }
  } catch (error) {
    console.error("Error deleting treatment addon:", error)
    return NextResponse.json(
      { error: "Failed to delete treatment addon" },
      { status: 500 }
    )
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const body = await request.json()
    const { action } = body

    let updateData: any = {
      updated_at: new Date().toISOString()
    }

    switch (action) {
      case "toggle_status":
        // Get current status first
        const { data: current, error: fetchError } = await supabase
          .from("treatment_addons")
          .select("is_active")
          .eq("id", params.id)
          .single()

        if (fetchError) throw fetchError

        updateData.is_active = !current.is_active
        break

      case "activate":
        updateData.is_active = true
        break

      case "deactivate":
        updateData.is_active = false
        break

      default:
        return NextResponse.json(
          { error: "Invalid action" },
          { status: 400 }
        )
    }

    const { data, error } = await supabase
      .from("treatment_addons")
      .update(updateData)
      .eq("id", params.id)
      .select()
      .single()

    if (error) {
      if (error.code === "PGRST116") {
        return NextResponse.json(
          { error: "Treatment addon not found" },
          { status: 404 }
        )
      }
      throw error
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Error updating treatment addon:", error)
    return NextResponse.json(
      { error: "Failed to update treatment addon" },
      { status: 500 }
    )
  }
}
