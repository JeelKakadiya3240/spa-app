import { type NextRequest, NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"
import { createServiceRoleClient } from "@/lib/supabase/server"

export async function GET(request: NextRequest) {
  try {
    console.log("🔍 Testing database connection...")

    const supabase = createClient()
    const supabaseAdmin = createServiceRoleClient()

    const results: any = {
      timestamp: new Date().toISOString(),
      tests: {},
      connected: false,
    }

    // Test 1: Basic connection
    try {
      const { data, error } = await supabase.from("user_profiles").select("count").limit(1)

      results.tests.basic_connection = {
        status: error ? "failed" : "success",
        error: error?.message,
        message: error ? `Connection failed: ${error.message}` : "Basic connection successful",
      }
    } catch (error) {
      results.tests.basic_connection = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Connection test failed",
      }
    }

    // Test 2: Admin connection
    try {
      const { data, error } = await supabaseAdmin.from("user_profiles").select("count").limit(1)

      results.tests.admin_connection = {
        status: error ? "failed" : "success",
        error: error?.message,
        message: error ? `Admin connection failed: ${error.message}` : "Admin connection successful",
      }
    } catch (error) {
      results.tests.admin_connection = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Admin connection test failed",
      }
    }

    // Test 3: Table existence
    try {
      const { data, error } = await supabaseAdmin
        .from("information_schema.tables")
        .select("table_name")
        .eq("table_schema", "public")
        .eq("table_name", "user_profiles")

      results.tests.table_exists = {
        status: error ? "failed" : data && data.length > 0 ? "success" : "failed",
        error: error?.message,
        message: error
          ? `Table check failed: ${error.message}`
          : data && data.length > 0
            ? "user_profiles table exists"
            : "user_profiles table not found",
      }
    } catch (error) {
      results.tests.table_exists = {
        status: "failed",
        error: error instanceof Error ? error.message : "Unknown error",
        message: "Table existence check failed",
      }
    }

    // Overall assessment
    const hasBasicConnection = results.tests.basic_connection?.status === "success"
    const hasAdminConnection = results.tests.admin_connection?.status === "success"
    const tableExists = results.tests.table_exists?.status === "success"

    results.connected = hasBasicConnection || hasAdminConnection
    results.assessment = {
      overall_status: results.connected ? "connected" : "failed",
      basic_connection: hasBasicConnection,
      admin_connection: hasAdminConnection,
      table_exists: tableExists,
      recommendation: !results.connected
        ? "Check database configuration"
        : !tableExists
          ? "Create user_profiles table"
          : "Database is working",
    }

    console.log("✅ Database test completed")

    return NextResponse.json({
      success: true,
      connected: results.connected,
      ...results,
    })
  } catch (error) {
    console.error("❌ Database test error:", error)
    return NextResponse.json(
      {
        success: false,
        connected: false,
        error: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
