import { type NextRequest, NextResponse } from "next/server"
import {
  getAvailableTreatments,
  getAvailableProducts,
  getActiveLocations,
  getPackages,
  testProductInventory,
  getProductInventoryByLocation,
  checkProductAvailability,
} from "@/lib/comprehensive-packages"
import { createClient } from "@supabase/supabase-js"

const supabaseAdmin = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: {
    autoRefreshToken: false,
    persistSession: false,
  },
})

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url)
  const type = searchParams.get("type")
  const locationId = searchParams.get("locationId")

  try {
    switch (type) {
      case "treatments":
        try {
          const treatments = await getAvailableTreatments()
          return NextResponse.json({
            success: true,
            data: treatments,
            message: `Loaded ${treatments.length} treatments`,
          })
        } catch (error) {
          return NextResponse.json({
            success: false,
            message: `Failed to load treatments: ${error instanceof Error ? error.message : "Unknown error"}`,
            data: [],
          })
        }

      case "products":
        try {
          const products = await getAvailableProducts()
          return NextResponse.json({
            success: true,
            data: products,
            message: `Loaded ${products.length} products`,
          })
        } catch (error) {
          return NextResponse.json({
            success: false,
            message: `Failed to load products: ${error instanceof Error ? error.message : "Unknown error"}`,
            data: [],
          })
        }

      case "locations":
        try {
          const locations = await getActiveLocations()
          return NextResponse.json({
            success: true,
            data: locations,
            message: `Loaded ${locations.length} locations`,
          })
        } catch (error) {
          return NextResponse.json({
            success: false,
            message: `Failed to load locations: ${error instanceof Error ? error.message : "Unknown error"}`,
            data: [],
          })
        }

      case "packages":
        try {
          const packages = await getPackages({ isActive: true })
          return NextResponse.json({
            success: true,
            data: packages,
            message: `Loaded ${packages.length} packages`,
          })
        } catch (error) {
          return NextResponse.json({
            success: false,
            message: `Failed to load packages: ${error instanceof Error ? error.message : "Unknown error"}`,
            data: [],
          })
        }

      case "inventory-test":
        try {
          const result = await testProductInventory()
          return NextResponse.json(result)
        } catch (error) {
          return NextResponse.json({
            success: false,
            message: `Inventory test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          })
        }

      case "inventory":
        try {
          // Deep inventory debugging
          const {
            data: inventoryData,
            error: inventoryError,
            count,
          } = await supabaseAdmin.from("product_inventory").select("*", { count: "exact" }).limit(5)

          if (inventoryError) {
            return NextResponse.json({
              tableExists: false,
              totalRecords: 0,
              error: inventoryError.message,
            })
          }

          // Get sample data for analysis
          const { data: sampleInventory } = await supabaseAdmin.from("product_inventory").select("*").limit(3)

          const debugInfo = {
            tableExists: true,
            totalRecords: count || 0,
            sampleRecords: sampleInventory || [],
            columnInfo:
              sampleInventory && sampleInventory.length > 0
                ? Object.keys(sampleInventory[0]).map((key) => ({
                    name: key,
                    type: typeof sampleInventory[0][key],
                    sampleValue: sampleInventory[0][key],
                  }))
                : [],
            joinTests: {
              productsJoin: { success: true, records: 0 },
              locationsJoin: { success: true, records: 0 },
              fullJoin: { success: true, records: 0 },
            },
            locationBreakdown: {},
          }

          return NextResponse.json(debugInfo)
        } catch (error) {
          return NextResponse.json({
            tableExists: false,
            totalRecords: 0,
            error: error instanceof Error ? error.message : "Unknown error",
          })
        }

      case "location-inventory":
        if (!locationId) {
          return NextResponse.json({
            success: false,
            message: "Location ID is required",
          })
        }

        try {
          const inventory = await getProductInventoryByLocation(locationId)

          // Test availability check if we have inventory
          let availability = null
          let testProducts = []

          if (inventory.length > 0) {
            testProducts = inventory.slice(0, 3).map((inv) => ({
              product_id: inv.product_id,
              quantity: Math.min((inv.current_stock || 0) + 1, 2),
            }))

            availability = await checkProductAvailability(locationId, testProducts)
          }

          return NextResponse.json({
            success: true,
            data: inventory,
            availability,
            testProducts,
            message: `Found ${inventory.length} products in inventory`,
          })
        } catch (error) {
          return NextResponse.json({
            success: false,
            message: `Failed to load location inventory: ${error instanceof Error ? error.message : "Unknown error"}`,
          })
        }

      default:
        // Default schema inspection
        const schemaResults: any = {}
        const tablesToTest = [
          "treatments",
          "products",
          "locations",
          "packages",
          "package_treatments",
          "package_products",
          "package_locations",
          "product_inventory",
          "client_profiles",
        ]

        for (const table of tablesToTest) {
          try {
            const { data, error, count } = await supabaseAdmin.from(table).select("*", { count: "exact" }).limit(1)

            if (error) {
              schemaResults[table] = {
                exists: false,
                error: error.message,
                code: error.code,
              }
            } else {
              schemaResults[table] = {
                exists: true,
                recordCount: count || 0,
                sampleRecord: data?.[0] || null,
              }
            }
          } catch (err) {
            schemaResults[table] = {
              exists: false,
              error: err instanceof Error ? err.message : "Unknown error",
            }
          }
        }

        return NextResponse.json(schemaResults)
    }
  } catch (error) {
    console.error("API Error:", error)
    return NextResponse.json(
      {
        success: false,
        message: `API Error: ${error instanceof Error ? error.message : "Unknown error"}`,
      },
      { status: 500 },
    )
  }
}
