import { NextResponse } from "next/server"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

interface TestResult {
  test: string
  status: "passed" | "failed" | "warning"
  message: string
  data?: any
}

export async function GET() {
  const results: TestResult[] = []
  const timestamp = new Date().toISOString()

  // Test 1: Packages table access
  try {
    const { data, error, count } = await supabaseAdmin.from("packages").select("*", { count: "exact" }).limit(1)

    if (error) {
      results.push({
        test: "packages_access",
        status: "failed",
        message: `Failed to access packages table: ${error.message}`,
        data: null,
      })
    } else {
      results.push({
        test: "packages_access",
        status: "passed",
        message: `Table accessible with ${count || 0} records`,
        data: { count, sample: data?.[0] || null },
      })
    }
  } catch (error) {
    results.push({
      test: "packages_access",
      status: "failed",
      message: `Exception accessing packages: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Test 2: Treatments table access
  try {
    const { data, error, count } = await supabaseAdmin.from("treatments").select("*", { count: "exact" }).limit(1)

    if (error) {
      results.push({
        test: "treatments_access",
        status: "failed",
        message: `Failed to access treatments table: ${error.message}`,
        data: null,
      })
    } else {
      results.push({
        test: "treatments_access",
        status: "passed",
        message: `Table accessible with ${count || 0} records`,
        data: { count, sample: data?.[0] || null },
      })
    }
  } catch (error) {
    results.push({
      test: "treatments_access",
      status: "failed",
      message: `Exception accessing treatments: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Test 3: Products table access
  try {
    const { data, error, count } = await supabaseAdmin.from("products").select("*", { count: "exact" }).limit(1)

    if (error) {
      results.push({
        test: "products_access",
        status: "failed",
        message: `Failed to access products table: ${error.message}`,
        data: null,
      })
    } else {
      results.push({
        test: "products_access",
        status: "passed",
        message: `Table accessible with ${count || 0} records`,
        data: { count, sample: data?.[0] || null },
      })
    }
  } catch (error) {
    results.push({
      test: "products_access",
      status: "failed",
      message: `Exception accessing products: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Test 4: Locations table access
  try {
    const { data, error, count } = await supabaseAdmin.from("locations").select("*", { count: "exact" }).limit(1)

    if (error) {
      results.push({
        test: "locations_access",
        status: "failed",
        message: `Failed to access locations table: ${error.message}`,
        data: null,
      })
    } else {
      results.push({
        test: "locations_access",
        status: "passed",
        message: `Table accessible with ${count || 0} records`,
        data: { count, sample: data?.[0] || null },
      })
    }
  } catch (error) {
    results.push({
      test: "locations_access",
      status: "failed",
      message: `Exception accessing locations: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Test 5: Product inventory table access
  try {
    const { data, error, count } = await supabaseAdmin
      .from("product_inventory")
      .select("*", { count: "exact" })
      .limit(1)

    if (error) {
      results.push({
        test: "product_inventory_access",
        status: "failed",
        message: `Failed to access product_inventory table: ${error.message}`,
        data: null,
      })
    } else {
      results.push({
        test: "product_inventory_access",
        status: "passed",
        message: `Table accessible with ${count || 0} records`,
        data: { count, sample: data?.[0] || null },
      })
    }
  } catch (error) {
    results.push({
      test: "product_inventory_access",
      status: "failed",
      message: `Exception accessing product_inventory: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Test 6: Package sessions table access
  try {
    const { data, error, count } = await supabaseAdmin.from("package_sessions").select("*", { count: "exact" }).limit(1)

    if (error) {
      results.push({
        test: "package_sessions_access",
        status: "failed",
        message: `Failed to access package_sessions table: ${error.message}`,
        data: null,
      })
    } else {
      results.push({
        test: "package_sessions_access",
        status: "passed",
        message: `Table accessible with ${count || 0} records`,
        data: { count, sample: data?.[0] || null },
      })
    }
  } catch (error) {
    results.push({
      test: "package_sessions_access",
      status: "failed",
      message: `Exception accessing package_sessions: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Test 7: Product inventory to products join
  try {
    const { data, error } = await supabaseAdmin
      .from("product_inventory")
      .select(`
        id,
        product_id,
        current_stock,
        products!inner (
          id,
          name,
          brand,
          base_retail_price
        )
      `)
      .limit(1)

    if (error) {
      results.push({
        test: "product_inventory_products",
        status: "failed",
        message: error.message,
        data: null,
      })
    } else {
      results.push({
        test: "product_inventory_products",
        status: "passed",
        message: `Join successful with ${data?.length || 0} records`,
        data: data?.[0] || null,
      })
    }
  } catch (error) {
    results.push({
      test: "product_inventory_products",
      status: "failed",
      message: `Exception in product inventory join: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Test 8: Package treatments join
  try {
    const { data, error } = await supabaseAdmin
      .from("package_treatments")
      .select(`
        id,
        package_id,
        treatment_id,
        treatments!inner (
          id,
          name
        )
      `)
      .limit(1)

    if (error) {
      results.push({
        test: "package_treatments_join",
        status: "failed",
        message: error.message,
        data: null,
      })
    } else {
      results.push({
        test: "package_treatments_join",
        status: "passed",
        message: `Join successful with ${data?.length || 0} records`,
        data: data?.[0] || null,
      })
    }
  } catch (error) {
    results.push({
      test: "package_treatments_join",
      status: "failed",
      message: `Exception in package treatments join: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Test 9: Package products join
  try {
    const { data, error } = await supabaseAdmin
      .from("package_products")
      .select(`
        id,
        package_id,
        product_id,
        products!inner (
          id,
          name
        )
      `)
      .limit(1)

    if (error) {
      results.push({
        test: "package_products_join",
        status: "failed",
        message: error.message,
        data: null,
      })
    } else {
      results.push({
        test: "package_products_join",
        status: "passed",
        message: `Join successful with ${data?.length || 0} records`,
        data: data?.[0] || null,
      })
    }
  } catch (error) {
    results.push({
      test: "package_products_join",
      status: "failed",
      message: `Exception in package products join: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Test 10: Environment variables
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  results.push({
    test: "env_NEXT_PUBLIC_SUPABASE_URL",
    status: supabaseUrl ? "passed" : "failed",
    message: supabaseUrl ? "Environment variable is set" : "Environment variable is missing",
    data: supabaseUrl ? { length: supabaseUrl.length } : null,
  })

  results.push({
    test: "env_SUPABASE_SERVICE_ROLE_KEY",
    status: serviceRoleKey ? "passed" : "failed",
    message: serviceRoleKey ? "Environment variable is set" : "Environment variable is missing",
    data: serviceRoleKey ? { length: serviceRoleKey.length } : null,
  })

  // Test 11: Sample inventory with products (alternative approach)
  try {
    const { data: inventoryData, error: invError } = await supabaseAdmin.from("product_inventory").select("*").limit(3)

    if (invError) {
      throw invError
    }

    const productIds = inventoryData?.map((inv) => inv.product_id) || []
    const { data: productsData, error: prodError } = await supabaseAdmin
      .from("products")
      .select("*")
      .in("id", productIds)

    if (prodError) {
      throw prodError
    }

    // Manual join
    const productMap = new Map(productsData?.map((p) => [p.id, p]) || [])
    const joinedData = inventoryData?.map((inv) => ({
      ...inv,
      product_name: productMap.get(inv.product_id)?.name || "Unknown",
      brand: productMap.get(inv.product_id)?.brand || "Unknown",
      base_retail_price: productMap.get(inv.product_id)?.base_retail_price || 0,
    }))

    results.push({
      test: "sample_inventory_with_products",
      status: "passed",
      message: `Manual join successful with ${joinedData?.length || 0} records`,
      data: joinedData?.[0] || null,
    })
  } catch (error) {
    results.push({
      test: "sample_inventory_with_products",
      status: "failed",
      message: `Manual join failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      data: null,
    })
  }

  // Summary
  const totalTests = results.length
  const passedTests = results.filter((r) => r.status === "passed").length
  const failedTests = results.filter((r) => r.status === "failed").length
  const warningTests = results.filter((r) => r.status === "warning").length

  return NextResponse.json({
    timestamp,
    tests: results,
    summary: {
      total_tests: totalTests,
      passed: passedTests,
      failed: failedTests,
      warnings: warningTests,
    },
  })
}
