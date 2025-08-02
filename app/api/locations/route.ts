import { type NextRequest, NextResponse } from "next/server"
import { getAllActiveLocations, getLocationBySlug } from "@/lib/locations"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const slug = searchParams.get("slug")

    if (slug) {
      // Get location by slug
      const result = await getLocationBySlug(slug)

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 404 })
      }

      return NextResponse.json([result.location])
    } else {
      // Get all active locations
      const result = await getAllActiveLocations()

      if (!result.success) {
        return NextResponse.json({ error: result.error }, { status: 500 })
      }

      return NextResponse.json(result.locations)
    }
  } catch (error) {
    console.error("Error in locations API:", error)
    return NextResponse.json({ error: "Internal server error" }, { status: 500 })
  }
}
