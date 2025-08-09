import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET() {
  try {
    console.log("🔍 DEBUG: Testing database connection...")

    const supabase = createClient()

    // Test basic connection
    const { data: connectionTest, error: connectionError } = await supabase
      .from("user_profiles")
      .select("count(*)")
      .limit(1)

    if (connectionError) {
      console.error("❌ DEBUG: Database connection failed:", connectionError)
      return NextResponse.json({
        connected: false,
        error: connectionError.message,
        details: connectionError,
      })
    }

    // Test table structure
    const { data: tableInfo, error: tableError } = await supabase.from("user_profiles").select("*").limit(1)

    console.log("✅ DEBUG: Database connection successful")

    return NextResponse.json({
      connected: true,
      table_accessible: !tableError,
      sample_count: connectionTest?.[0]?.count || 0,
      message: "Database connection successful",
    })
  } catch (error) {
    console.error("❌ DEBUG: Database test error:", error)
    return NextResponse.json({
      connected: false,
      error: error instanceof Error ? error.message : "Unknown error",
      details: error,
    })
  }
}
