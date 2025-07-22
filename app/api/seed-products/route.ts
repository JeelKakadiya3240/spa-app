import { NextResponse } from "next/server"
import { createClient } from "@/lib/supabase"

export async function POST() {
  try {
    const supabase = createClient()
    
    console.log("🌱 Seeding products...")
    
    // Sample products based on the data you showed in the original request
    const sampleProducts = [
      {
        name: "Anti-Aging Cream",
        description: "Advanced anti-aging moisturizer",
        sku: "AAC001",
        base_retail_price: 129.99,
        brand: "SkinCare Pro",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Collagen Supplement",
        description: "Marine collagen powder",
        sku: "COL001",
        base_retail_price: 49.99,
        brand: "WellnessPlus",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Collagen Supplement",
        description: "Marine collagen peptides for skin health",
        sku: "CS-005",
        base_retail_price: 55.00,
        brand: "VitalHealth",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Foundation Brush",
        description: "Professional foundation application brush",
        sku: "FB-003",
        base_retail_price: 35.00,
        brand: "ProTools",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Hydrating Face Mask",
        description: "Deep hydrating mask with hyaluronic acid",
        sku: "HFM-002",
        base_retail_price: 25.00,
        brand: "AquaGlow",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Hydrating Serum",
        description: "Premium hydrating facial serum",
        sku: "HS001",
        base_retail_price: 89.99,
        brand: "SkinCare Pro",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Lip Gloss Set",
        description: "Set of 6 high-shine lip glosses",
        sku: "LGS-004",
        base_retail_price: 28.00,
        brand: "GlamLux",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Test Cleansing Oil",
        description: "Gentle makeup removing oil",
        sku: "TEST-CLN-003",
        base_retail_price: 42.00,
        brand: "PureBeauty",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Test Hydrating Serum",
        description: "Premium hydrating facial serum",
        sku: "TEST-HYD-001",
        base_retail_price: 89.99,
        brand: "SkinCare Pro",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Test Vitamin C Cream",
        description: "Brightening vitamin C face cream",
        sku: "TEST-VIT-002",
        base_retail_price: 65.50,
        brand: "GlowLab",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Vitamin C Serum",
        description: "Brightening vitamin C serum",
        sku: "VCS001",
        base_retail_price: 79.99,
        brand: "GlowLab",
        unit: "each",
        is_taxable: true,
        is_active: true
      },
      {
        name: "Vitamin C Serum",
        description: "Brightening vitamin C serum for all skin types",
        sku: "VCS-001",
        base_retail_price: 45.00,
        brand: "SkinLux",
        unit: "each",
        is_taxable: true,
        is_active: true
      }
    ]
    
    // First, check if products already exist
    const { data: existingProducts } = await supabase
      .from('products')
      .select('sku')

    const existingSKUs = new Set(existingProducts?.map(p => p.sku) || [])
    const newProducts = sampleProducts.filter(p => !existingSKUs.has(p.sku))

    if (newProducts.length === 0) {
      return NextResponse.json({
        success: true,
        message: "All products already exist",
        skipped: sampleProducts.length
      })
    }

    // Try to insert the new products
    const { data, error } = await supabase
      .from('products')
      .insert(newProducts)
      .select()
    
    if (error) {
      console.error("❌ Error inserting products:", error)
      return NextResponse.json({
        success: false,
        error: error.message,
        details: error.details,
        hint: error.hint,
        code: error.code
      }, { status: 500 })
    }
    
    console.log("✅ Products seeded successfully:", data?.length || 0, "items")
    
    return NextResponse.json({
      success: true,
      message: `Successfully seeded ${data?.length || 0} products`,
      products: data
    })
    
  } catch (error) {
    console.error("💥 Seeding error:", error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}
