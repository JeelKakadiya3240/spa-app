import { type NextRequest, NextResponse } from "next/server"
import { getProduct, updateProduct, deleteProduct, hardDeleteProduct, type UpdateProductData } from "@/lib/products"

// GET - Retrieve single product by ID
export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json({ success: false, error: "Product ID is required" }, { status: 400 })
    }

    const product = await getProduct(id)

    return NextResponse.json({
      success: true,
      data: product,
    })
  } catch (error) {
    console.error(`GET /api/products/${params.id} error:`, error)

    if (error instanceof Error && error.message === "Product not found") {
      return NextResponse.json({ success: false, error: "Product not found" }, { status: 404 })
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to fetch product",
      },
      { status: 500 },
    )
  }
}

// PUT - Update specific product
export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json({ success: false, error: "Product ID is required" }, { status: 400 })
    }

    const body = await request.json()

    // Validate optional fields
    if (body.name !== undefined && (typeof body.name !== "string" || body.name.trim().length === 0)) {
      return NextResponse.json({ success: false, error: "Name must be a non-empty string" }, { status: 400 })
    }

    if (body.description !== undefined && body.description !== null && typeof body.description !== "string") {
      return NextResponse.json({ success: false, error: "Description must be a string or null" }, { status: 400 })
    }

    if (body.sku !== undefined && (typeof body.sku !== "string" || body.sku.trim().length === 0)) {
      return NextResponse.json({ success: false, error: "SKU must be a non-empty string" }, { status: 400 })
    }

    if (
      body.base_retail_price !== undefined &&
      (typeof body.base_retail_price !== "number" || body.base_retail_price < 0)
    ) {
      return NextResponse.json(
        { success: false, error: "Base retail price must be a non-negative number" },
        { status: 400 },
      )
    }

    if (body.brand !== undefined && body.brand !== null && typeof body.brand !== "string") {
      return NextResponse.json({ success: false, error: "Brand must be a string or null" }, { status: 400 })
    }

    if (body.size_volume !== undefined && body.size_volume !== null && typeof body.size_volume !== "string") {
      return NextResponse.json({ success: false, error: "Size/volume must be a string or null" }, { status: 400 })
    }

    if (body.unit !== undefined && (typeof body.unit !== "string" || body.unit.trim().length === 0)) {
      return NextResponse.json({ success: false, error: "Unit must be a non-empty string" }, { status: 400 })
    }

    if (body.is_taxable !== undefined && typeof body.is_taxable !== "boolean") {
      return NextResponse.json({ success: false, error: "is_taxable must be a boolean" }, { status: 400 })
    }

    if (body.is_active !== undefined && typeof body.is_active !== "boolean") {
      return NextResponse.json({ success: false, error: "is_active must be a boolean" }, { status: 400 })
    }

    const updateData: UpdateProductData = {}

    // Only include fields that are provided
    if (body.name !== undefined) updateData.name = body.name
    if (body.description !== undefined) updateData.description = body.description
    if (body.sku !== undefined) updateData.sku = body.sku
    if (body.category_id !== undefined) updateData.category_id = body.category_id
    if (body.base_retail_price !== undefined) updateData.base_retail_price = body.base_retail_price
    if (body.brand !== undefined) updateData.brand = body.brand
    if (body.size_volume !== undefined) updateData.size_volume = body.size_volume
    if (body.unit !== undefined) updateData.unit = body.unit
    if (body.is_taxable !== undefined) updateData.is_taxable = body.is_taxable
    if (body.is_active !== undefined) updateData.is_active = body.is_active

    const product = await updateProduct(id, updateData)

    return NextResponse.json({
      success: true,
      data: product,
    })
  } catch (error) {
    console.log(`📡 PUT /api/products/${(await params).id} error:`, error)

    if (error instanceof Error && error.message === "Product not found") {
      return NextResponse.json({ success: false, error: "Product not found" }, { status: 404 })
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to update product",
      },
      { status: 500 },
    )
  }
}

// DELETE - Delete specific product
export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    const { id } = await params

    if (!id) {
      return NextResponse.json({ success: false, error: "Product ID is required" }, { status: 400 })
    }

    // Always use hard delete (permanent deletion)
    const result = await hardDeleteProduct(id)

    if (result.error) {
      return NextResponse.json({
        success: false,
        error: result.error.message || "Failed to delete product",
      }, { status: 500 })
    }

    return NextResponse.json({
      success: true,
      message: "Product permanently deleted",
    })
  } catch (error) {
    console.error(`DELETE /api/products/${params.id} error:`, error)

    if (error instanceof Error && error.message === "Product not found") {
      return NextResponse.json({ success: false, error: "Product not found" }, { status: 404 })
    }

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "Failed to delete product",
      },
      { status: 500 },
    )
  }
}
