import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

function generateMembershipNumber(): string {
  const prefix = "SPA"
  const timestamp = Date.now().toString().slice(-6)
  const random = Math.floor(Math.random() * 1000)
    .toString()
    .padStart(3, "0")
  return `${prefix}-${timestamp}-${random}`
}

function generateQRCode(membershipNumber: string): string {
  return `QR-${membershipNumber}`
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const membershipType = searchParams.get("membership_type")
    const isActive = searchParams.get("is_active")
    const hasAllergies = searchParams.get("has_allergies")
    const hasMedicalConditions = searchParams.get("has_medical_conditions")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    let query = supabase.from("client_profiles").select("*").order("created_at", { ascending: false })

    // Apply filters
    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,last_name.ilike.%${search}%,email.ilike.%${search}%,phone.ilike.%${search}%,membership_number.ilike.%${search}%`,
      )
    }

    if (membershipType) {
      query = query.eq("membership_type", membershipType)
    }

    if (isActive !== null) {
      query = query.eq("is_active", isActive === "true")
    }

    if (hasAllergies === "true") {
      query = query.not("allergies", "is", null)
    } else if (hasAllergies === "false") {
      query = query.is("allergies", null)
    }

    if (hasMedicalConditions === "true") {
      query = query.not("medical_conditions", "is", null)
    } else if (hasMedicalConditions === "false") {
      query = query.is("medical_conditions", null)
    }

    // Apply pagination
    query = query.range(offset, offset + limit - 1)

    const { data, error, count } = await query

    if (error) {
      console.error("Error fetching clients:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({
      data: data || [],
      count,
      limit,
      offset,
    })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      first_name,
      last_name,
      email,
      phone,
      date_of_birth,
      address,
      city,
      state,
      zip_code,
      emergency_contact_name,
      emergency_contact_phone,
      medical_conditions,
      allergies,
      medications,
      marketing_consent,
      notes,
      membership_type,
      preferred_therapist,
    } = body

    if (!first_name || !last_name || !email) {
      return NextResponse.json(
        {
          error: "First name, last name, and email are required",
        },
        { status: 400 },
      )
    }

    const membershipNumber = generateMembershipNumber()
    const qrCode = generateQRCode(membershipNumber)

    const { data, error } = await supabase
      .from("client_profiles")
      .insert([
        {
          first_name,
          last_name,
          email,
          phone,
          date_of_birth,
          address,
          city,
          state,
          zip_code,
          emergency_contact_name,
          emergency_contact_phone,
          medical_conditions,
          allergies,
          medications,
          marketing_consent: marketing_consent || false,
          notes,
          membership_type: membership_type || "standard",
          preferred_therapist,
          membership_number: membershipNumber,
          qr_code: qrCode,
          total_spent: 0.0,
          total_visits: 0,
          is_active: true,
        },
      ])
      .select()
      .single()

    if (error) {
      console.error("Error creating client:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const {
      id,
      first_name,
      last_name,
      email,
      phone,
      date_of_birth,
      address,
      city,
      state,
      zip_code,
      emergency_contact_name,
      emergency_contact_phone,
      medical_conditions,
      allergies,
      medications,
      marketing_consent,
      notes,
      membership_type,
      preferred_therapist,
      total_spent,
      total_visits,
      is_active,
    } = body

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    const updateData: any = { updated_at: new Date().toISOString() }

    if (first_name !== undefined) updateData.first_name = first_name
    if (last_name !== undefined) updateData.last_name = last_name
    if (email !== undefined) updateData.email = email
    if (phone !== undefined) updateData.phone = phone
    if (date_of_birth !== undefined) updateData.date_of_birth = date_of_birth
    if (address !== undefined) updateData.address = address
    if (city !== undefined) updateData.city = city
    if (state !== undefined) updateData.state = state
    if (zip_code !== undefined) updateData.zip_code = zip_code
    if (emergency_contact_name !== undefined) updateData.emergency_contact_name = emergency_contact_name
    if (emergency_contact_phone !== undefined) updateData.emergency_contact_phone = emergency_contact_phone
    if (medical_conditions !== undefined) updateData.medical_conditions = medical_conditions
    if (allergies !== undefined) updateData.allergies = allergies
    if (medications !== undefined) updateData.medications = medications
    if (marketing_consent !== undefined) updateData.marketing_consent = marketing_consent
    if (notes !== undefined) updateData.notes = notes
    if (membership_type !== undefined) updateData.membership_type = membership_type
    if (preferred_therapist !== undefined) updateData.preferred_therapist = preferred_therapist
    if (total_spent !== undefined) updateData.total_spent = total_spent
    if (total_visits !== undefined) updateData.total_visits = total_visits
    if (is_active !== undefined) updateData.is_active = is_active

    const { data, error } = await supabase.from("client_profiles").update(updateData).eq("id", id).select().single()

    if (error) {
      console.error("Error updating client:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 })
    }

    return NextResponse.json(data)
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    // Soft delete - set is_active to false
    const { data, error } = await supabase
      .from("client_profiles")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    if (error) {
      console.error("Error deleting client:", error)
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    if (!data) {
      return NextResponse.json({ error: "Client not found" }, { status: 404 })
    }

    return NextResponse.json({ message: "Client deleted successfully" })
  } catch (error) {
    console.error("Unexpected error:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
