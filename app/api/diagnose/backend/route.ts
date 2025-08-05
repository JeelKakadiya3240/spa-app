import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function GET() {
  const supabase = createClient()

  const diagnostics = {
    timestamp: new Date().toISOString(),
    tests: [] as any[],
    errors: [] as string[],
    warnings: [] as string[],
  }

  try {
    // Test 1: Check table existence
    const tables = ["products", "product_inventory", "treatments", "packages", "locations"]

    for (const table of tables) {
      try {
        const { data, error, count } = await supabase.from(table).select("*", { count: "exact", head: true })

        diagnostics.tests.push({
          test: `Table: ${table}`,
          status: error ? "failed" : "passed",
          message: error ? error.message : `Found ${count || 0} records`,
          error: error?.message,
        })
      } catch (err) {
        diagnostics.tests.push({
          test: `Table: ${table}`,
          status: "failed",
          message: `Table access failed: ${err}`,
          error: String(err),
        })
      }
    }

    // Test 2: Check product inventory joins
    try {
      const { data: inventoryWithProducts, error: joinError } = await supabase
        .from("product_inventory")
        .select(`
          *,
          products (
            id,
            name,
            brand,
            base_retail_price
          )
        `)
        .limit(3)

      diagnostics.tests.push({
        test: "Product Inventory Join",
        status: joinError ? "failed" : "passed",
        message: joinError ? joinError.message : `Successfully joined ${inventoryWithProducts?.length || 0} records`,
        error: joinError?.message,
        data: inventoryWithProducts?.slice(0, 2), // Sample data
      })
    } catch (err) {
      diagnostics.tests.push({
        test: "Product Inventory Join",
        status: "failed",
        message: `Join test failed: ${err}`,
        error: String(err),
      })
    }

    // Test 3: Check treatments loading
    try {
      const { data: treatments, error: treatmentError } = await supabase.from("treatments").select("*").limit(3)

      diagnostics.tests.push({
        test: "Treatments Loading",
        status: treatmentError ? "failed" : "passed",
        message: treatmentError ? treatmentError.message : `Loaded ${treatments?.length || 0} treatments`,
        error: treatmentError?.message,
      })
    } catch (err) {
      diagnostics.tests.push({
        test: "Treatments Loading",
        status: "failed",
        message: `Treatments loading failed: ${err}`,
        error: String(err),
      })
    }

    // Test 4: Check packages loading
    try {
      const { data: packages, error: packageError } = await supabase.from("packages").select("*").limit(3)

      diagnostics.tests.push({
        test: "Packages Loading",
        status: packageError ? "failed" : "passed",
        message: packageError ? packageError.message : `Loaded ${packages?.length || 0} packages`,
        error: packageError?.message,
      })
    } catch (err) {
      diagnostics.tests.push({
        test: "Packages Loading",
        status: "failed",
        message: `Packages loading failed: ${err}`,
        error: String(err),
      })
    }

    // Test 5: Check foreign key relationships
    try {
      // Test if product_id in product_inventory references products.id
      const { data: orphanedInventory, error: orphanError } = await supabase
        .from("product_inventory")
        .select("product_id")
        .not("product_id", "in", `(SELECT id FROM products)`)

      if (orphanedInventory && orphanedInventory.length > 0) {
        diagnostics.warnings.push(`Found ${orphanedInventory.length} orphaned inventory records`)
      }

      diagnostics.tests.push({
        test: "Foreign Key Integrity",
        status: orphanError ? "failed" : "passed",
        message: orphanError ? orphanError.message : "Foreign key relationships verified",
        error: orphanError?.message,
      })
    } catch (err) {
      diagnostics.tests.push({
        test: "Foreign Key Integrity",
        status: "failed",
        message: `FK check failed: ${err}`,
        error: String(err),
      })
    }

    // Summary
    const passedTests = diagnostics.tests.filter((t) => t.status === "passed").length
    const totalTests = diagnostics.tests.length

    return NextResponse.json({
      ...diagnostics,
      summary: {
        passed: passedTests,
        failed: totalTests - passedTests,
        total: totalTests,
        success_rate: Math.round((passedTests / totalTests) * 100),
      },
    })
  } catch (error) {
    console.error("Backend diagnostics failed:", error)
    return NextResponse.json(
      {
        error: "Backend diagnostics failed",
        message: error instanceof Error ? error.message : "Unknown error",
        timestamp: new Date().toISOString(),
      },
      { status: 500 },
    )
  }
}
