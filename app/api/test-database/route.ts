import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET() {
  try {
    const diagnostics = {
      timestamp: new Date().toISOString(),
      tests: [] as any[],
      summary: {
        total_tests: 0,
        passed: 0,
        failed: 0,
        warnings: 0,
      },
    }

    // Test 1: Basic table access
    console.log("🧪 Testing basic table access...")

    const tables = ["packages", "treatments", "products", "locations", "product_inventory", "package_sessions"]

    for (const table of tables) {
      try {
        const { data, error, count } = await supabaseAdmin.from(table).select("*", { count: "exact" }).limit(1)

        diagnostics.tests.push({
          test: `${table}_access`,
          status: error ? "failed" : "passed",
          message: error ? error.message : `Table accessible with ${count || 0} records`,
          data: error ? null : { count, sample: data?.[0] || null },
        })

        if (error) {
          diagnostics.summary.failed++
        } else {
          diagnostics.summary.passed++
        }
      } catch (err) {
        diagnostics.tests.push({
          test: `${table}_access`,
          status: "failed",
          message: `Exception: ${err instanceof Error ? err.message : "Unknown error"}`,
          data: null,
        })
        diagnostics.summary.failed++
      }
    }

    // Test 2: Foreign key relationships
    console.log("🧪 Testing foreign key relationships...")

    const joinTests = [
      {
        name: "product_inventory_products",
        query: supabaseAdmin
          .from("product_inventory")
          .select(`
            id,
            product_id,
            current_stock,
            products!inner(id, name)
          `)
          .limit(1),
      },
      {
        name: "package_treatments_join",
        query: supabaseAdmin
          .from("package_treatments")
          .select(`
            id,
            package_id,
            treatment_id,
            treatments!inner(id, name)
          `)
          .limit(1),
      },
      {
        name: "package_products_join",
        query: supabaseAdmin
          .from("package_products")
          .select(`
            id,
            package_id,
            product_id,
            products!inner(id, name)
          `)
          .limit(1),
      },
    ]

    for (const test of joinTests) {
      try {
        const { data, error } = await test.query

        diagnostics.tests.push({
          test: test.name,
          status: error ? "failed" : "passed",
          message: error ? error.message : `Join successful with ${data?.length || 0} records`,
          data: error ? null : data?.[0] || null,
        })

        if (error) {
          diagnostics.summary.failed++
        } else {
          diagnostics.summary.passed++
        }
      } catch (err) {
        diagnostics.tests.push({
          test: test.name,
          status: "failed",
          message: `Exception: ${err instanceof Error ? err.message : "Unknown error"}`,
          data: null,
        })
        diagnostics.summary.failed++
      }
    }

    // Test 3: Environment variables
    console.log("🧪 Testing environment variables...")

    const envTests = [
      { name: "NEXT_PUBLIC_SUPABASE_URL", value: process.env.NEXT_PUBLIC_SUPABASE_URL },
      { name: "SUPABASE_SERVICE_ROLE_KEY", value: process.env.SUPABASE_SERVICE_ROLE_KEY ? "***SET***" : undefined },
    ]

    for (const envTest of envTests) {
      diagnostics.tests.push({
        test: `env_${envTest.name}`,
        status: envTest.value ? "passed" : "failed",
        message: envTest.value ? "Environment variable is set" : "Environment variable is missing",
        data: envTest.value ? { length: envTest.value.length } : null,
      })

      if (envTest.value) {
        diagnostics.summary.passed++
      } else {
        diagnostics.summary.failed++
      }
    }

    // Test 4: Sample data queries
    console.log("🧪 Testing sample data queries...")

    try {
      const { data: sampleData, error: sampleError } = await supabaseAdmin
        .from("product_inventory")
        .select(`
          id,
          product_id,
          location_id,
          current_stock,
          products!inner(id, name, brand, base_retail_price)
        `)
        .limit(3)

      diagnostics.tests.push({
        test: "sample_inventory_with_products",
        status: sampleError ? "failed" : "passed",
        message: sampleError
          ? sampleError.message
          : `Retrieved ${sampleData?.length || 0} inventory records with product details`,
        data: sampleError ? null : sampleData,
      })

      if (sampleError) {
        diagnostics.summary.failed++
      } else {
        diagnostics.summary.passed++
      }
    } catch (err) {
      diagnostics.tests.push({
        test: "sample_inventory_with_products",
        status: "failed",
        message: `Exception: ${err instanceof Error ? err.message : "Unknown error"}`,
        data: null,
      })
      diagnostics.summary.failed++
    }

    diagnostics.summary.total_tests = diagnostics.tests.length

    console.log(
      `✅ Diagnostics complete: ${diagnostics.summary.passed}/${diagnostics.summary.total_tests} tests passed`,
    )

    return NextResponse.json(diagnostics)
  } catch (error) {
    console.error("❌ Diagnostics failed:", error)
    return NextResponse.json(
      {
        error: "Diagnostics failed",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
