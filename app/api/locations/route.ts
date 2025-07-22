import { type NextRequest, NextResponse } from "next/server"
import { getLocations } from "@/lib/locations"



export async function GET(request: NextRequest) {
  try {
    const result = await getLocations()

    if (result.success) {
      return NextResponse.json({
        success: true,
        data: result.locations
      })
    } else {
      return NextResponse.json({
        success: false,
        error: result.error
      }, { status: 500 })
    }
  } catch (error: any) {
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  const { hasAccess, error: accessError } = await checkAdminAccess(request)

  if (!hasAccess) {
    return NextResponse.json({ error: accessError }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { name, latitude, longitude } = body

    if (!name || !latitude || !longitude) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const { data, error } = await supabase.from("locations").insert([{ name, latitude, longitude }]).select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data, { status: 201 })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  const { hasAccess, error: accessError } = await checkAdminAccess(request)

  if (!hasAccess) {
    return NextResponse.json({ error: accessError }, { status: 403 })
  }

  try {
    const body = await request.json()
    const { id, name, latitude, longitude } = body

    if (!id || !name || !latitude || !longitude) {
      return NextResponse.json({ error: "Missing required fields" }, { status: 400 })
    }

    const { data, error } = await supabase.from("locations").update({ name, latitude, longitude }).eq("id", id).select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json(data)
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}

export async function DELETE(request: NextRequest) {
  const { hasAccess, error: accessError } = await checkAdminAccess(request)

  if (!hasAccess) {
    return NextResponse.json({ error: accessError }, { status: 403 })
  }

  try {
    const { searchParams } = new URL(request.url)
    const id = searchParams.get("id")

    if (!id) {
      return NextResponse.json({ error: "Missing location ID" }, { status: 400 })
    }

    const { data, error } = await supabase.from("locations").delete().eq("id", id).select()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ message: "Location deleted successfully" })
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 })
  }
}
