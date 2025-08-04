import { type NextRequest, NextResponse } from "next/server"
import { prisma } from "@/lib/prisma"

function generateSlug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .trim()
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const search = searchParams.get("search")
    const city = searchParams.get("city")
    const state = searchParams.get("state")
    const active = searchParams.get("active")
    const limit = Number.parseInt(searchParams.get("limit") || "50")
    const offset = Number.parseInt(searchParams.get("offset") || "0")

    const where: any = {}

    if (active !== null) {
      where.is_active = active === "true"
    }

    const locations = await prisma.location.findMany({
      where,
      orderBy: {
        name: "asc",
      },
      skip: offset,
      take: limit,
    })

    return NextResponse.json(locations)
  } catch (error) {
    console.error("Error fetching locations:", error)
    return NextResponse.json({ error: "Failed to fetch locations" }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { name, address, city, state, zip_code, phone, email, timezone, description, business_hours } = body

    if (!name) {
      return NextResponse.json({ error: "Name is required" }, { status: 400 })
    }

    const slug = generateSlug(name)

    const location = await prisma.location.create({
      data: {
        name,
        slug,
        address,
        city,
        state,
        zip_code,
        phone,
        email,
        timezone: timezone || "America/New_York",
        description,
        business_hours: business_hours || {
          monday: { open: "09:00", close: "18:00" },
          tuesday: { open: "09:00", close: "18:00" },
          wednesday: { open: "09:00", close: "18:00" },
          thursday: { open: "09:00", close: "18:00" },
          friday: { open: "09:00", close: "18:00" },
          saturday: { open: "10:00", close: "16:00" },
          sunday: { closed: true },
        },
        is_active: body.is_active ?? true,
      },
    })

    return NextResponse.json(location, { status: 201 })
  } catch (error) {
    console.error("Error creating location:", error)
    return NextResponse.json({ error: "Failed to create location" }, { status: 500 })
  }
}

export async function PUT(request: NextRequest) {
  try {
    const body = await request.json()
    const { id, name, address, city, state, zip_code, phone, email, timezone, description, business_hours, is_active } =
      body

    if (!id) {
      return NextResponse.json({ error: "ID is required" }, { status: 400 })
    }

    const updateData: any = { updated_at: new Date().toISOString() }

    if (name !== undefined) {
      updateData.name = name
      updateData.slug = generateSlug(name)
    }
    if (address !== undefined) updateData.address = address
    if (city !== undefined) updateData.city = city
    if (state !== undefined) updateData.state = state
    if (zip_code !== undefined) updateData.zip_code = zip_code
    if (phone !== undefined) updateData.phone = phone
    if (email !== undefined) updateData.email = email
    if (timezone !== undefined) updateData.timezone = timezone
    if (description !== undefined) updateData.description = description
    if (business_hours !== undefined) updateData.business_hours = business_hours
    if (is_active !== undefined) updateData.is_active = is_active

    const location = await prisma.location.update({
      where: { id },
      data: updateData,
    })

    return NextResponse.json(location)
  } catch (error) {
    console.error("Error updating location:", error)
    return NextResponse.json({ error: "Failed to update location" }, { status: 500 })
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
    const location = await prisma.location.update({
      where: { id },
      data: {
        is_active: false,
        updated_at: new Date().toISOString(),
      },
    })

    return NextResponse.json({ message: "Location deleted successfully" })
  } catch (error) {
    console.error("Error deleting location:", error)
    return NextResponse.json({ error: "Failed to delete location" }, { status: 500 })
  }
}
