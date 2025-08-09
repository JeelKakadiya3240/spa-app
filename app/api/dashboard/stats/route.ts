import { NextResponse } from "next/server"
import { getDashboardStats } from "@/lib/database"
import { requireStaff } from "@/lib/auth"

export async function GET() {
  try {
    await requireStaff()
    const stats = await getDashboardStats()
    return NextResponse.json(stats)
  } catch (error) {
    console.error("Error fetching dashboard stats:", error)
    return NextResponse.json({ error: "Failed to fetch dashboard stats" }, { status: 500 })
  }
}
