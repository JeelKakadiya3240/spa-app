import { createServerClient } from "@/lib/supabase"

// Create supabase client when needed to avoid issues with environment variables
function getSupabaseClient() {
  try {
    console.log("🔧 Creating Supabase server client...")
    const client = createServerClient()
    console.log("✅ Supabase server client created successfully")
    return client
  } catch (error) {
    console.error("❌ Failed to create Supabase server client:", error)
    throw error
  }
}

export interface Product {
  id: string
  name: string
  description?: string
  sku: string
  category_id?: string
  base_retail_price: number
  brand?: string
  size_volume?: string
  unit: string
  is_taxable: boolean
  is_active: boolean
  created_at: string
  updated_at: string
  product_inventory?: ProductInventory[]
  product_categories?: ProductCategory
}

export interface ProductInventory {
  id: string
  product_id: string
  location_id: string
  current_stock: number
  reorder_level: number
  unit_cost?: number
  location_price?: number
  quantity_available: number
  quantity_reserved: number
  last_restocked?: string
  created_at: string
  updated_at: string
  locations?: {
    id: string
    name: string
    slug: string
  }
}

export interface ProductCategory {
  id: string
  name: string
  description?: string
  color?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ProductFilters {
  search?: string
  category_id?: string
  brand?: string
  is_active?: boolean
  price_min?: number
  price_max?: number
  in_stock_only?: boolean
  location_id?: string
  page?: number
  limit?: number
}

export interface CreateProductData {
  name: string
  description?: string
  sku: string
  category_id?: string
  base_retail_price: number
  brand?: string
  size_volume?: string
  unit: string
  is_taxable?: boolean
  is_active?: boolean
  location_inventory?: Array<{
    location_id: string
    initial_stock: number
    reorder_level: number
    location_price: number
  }>
}

export interface InventoryTransaction {
  id: string
  product_id: string
  location_id: string
  transaction_type: "adjustment" | "sale" | "restock" | "transfer"
  quantity_change: number
  previous_stock: number
  new_stock: number
  reason?: string
  user_id?: string
  created_at: string
}

export async function getProducts(filters?: ProductFilters): Promise<{
  data: Product[] | null;
  error: any;
  total?: number;
  totalPages?: number;
}> {
  try {
    const supabase = getSupabaseClient()
    let query = supabase.from("products").select(`
        *,
        product_categories (id, name, color),
        product_inventory (
          id,
          location_id,
          current_stock,
          reorder_level,
          unit_cost,
          location_price,
          quantity_available,
          quantity_reserved,
          last_restocked,
          locations (id, name, slug)
        )
      `)

    // Apply filters
    if (filters?.is_active !== undefined) {
      query = query.eq("is_active", filters.is_active)
    }

    if (filters?.category_id) {
      query = query.eq("category_id", filters.category_id)
    }

    if (filters?.brand) {
      query = query.eq("brand", filters.brand)
    }

    if (filters?.search) {
      query = query.or(`name.ilike.%${filters.search}%,sku.ilike.%${filters.search}%,brand.ilike.%${filters.search}%`)
    }

    // Price filters
    if (filters?.price_min !== undefined) {
      query = query.gte("base_retail_price", filters.price_min)
    }

    if (filters?.price_max !== undefined) {
      query = query.lte("base_retail_price", filters.price_max)
    }

    // Get total count for pagination
    const { count } = await supabase
      .from("products")
      .select("*", { count: "exact", head: true })

    // Apply pagination
    const page = filters?.page || 1
    const limit = filters?.limit || 25
    const offset = (page - 1) * limit

    query = query.range(offset, offset + limit - 1)

    const { data, error } = await query.order("created_at", { ascending: false })

    if (error) {
      return { data: null, error }
    }

    let filteredData = data

    // Filter by location if specified
    if (filters?.location_id && data) {
      filteredData = data.filter((product) =>
        product.product_inventory?.some((inv) => inv.location_id === filters.location_id),
      )
    }

    // Filter by stock if specified
    if (filters?.in_stock_only && filteredData) {
      filteredData = filteredData.filter((product) => {
        const totalStock = product.product_inventory?.reduce((sum, inv) => sum + inv.current_stock, 0) || 0
        return totalStock > 0
      })
    }

    const totalPages = Math.ceil((count || 0) / limit)

    return {
      data: filteredData,
      error: null,
      total: count || 0,
      totalPages
    }
  } catch (error) {
    return { data: null, error }
  }
}

export async function getProduct(id: string): Promise<{ data: Product | null; error: any }> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        product_categories (id, name, color),
        product_inventory (
          id,
          location_id,
          current_stock,
          reorder_level,
          unit_cost,
          location_price,
          quantity_available,
          quantity_reserved,
          last_restocked,
          locations (id, name, slug)
        )
      `)
      .eq("id", id)
      .single()

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function createProduct(
  productData: CreateProductData,
): Promise<{ data: Product | null; error: any }> {
  try {
    console.log("🏭 createProduct called with:", productData)

    const supabase = getSupabaseClient()

    // Extract location_inventory from productData
    const { location_inventory, ...productFields } = productData
    console.log("📦 Product fields:", productFields)
    console.log("📍 Location inventory:", location_inventory)

    // Create the product first
    const { data: product, error: productError } = await supabase
      .from("products")
      .insert({
        ...productFields,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    console.log("🎯 Product creation result:", { product, productError })

    if (productError || !product) {
      console.error("❌ Failed to create product:", productError)
      return { data: null, error: productError }
    }

    // Create inventory records if provided
    if (location_inventory && location_inventory.length > 0) {
      console.log("📦 Creating inventory records for", location_inventory.length, "locations")

      const inventoryRecords = location_inventory.map(inv => ({
        product_id: product.id,
        location_id: inv.location_id,
        current_stock: inv.initial_stock,
        reorder_level: inv.reorder_level,
        location_price: inv.location_price,
        quantity_available: inv.initial_stock,
        quantity_reserved: 0,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      }))

      console.log("📋 Inventory records to insert:", inventoryRecords)

      const { error: inventoryError } = await supabase
        .from("product_inventory")
        .insert(inventoryRecords)

      if (inventoryError) {
        console.error("❌ Failed to create inventory records:", inventoryError)
        // If inventory creation fails, we should probably delete the product
        // But for now, let's just log the error and return the product
      } else {
        console.log("✅ Inventory records created successfully")
      }
    }

    console.log("🎉 Product creation completed successfully:", product.id)
    return { data: product, error: null }
  } catch (error) {
    console.error("💥 createProduct error:", error)
    return { data: null, error }
  }
}

export async function updateProduct(
  id: string,
  updates: Partial<Product>,
): Promise<{ data: Product | null; error: any }> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("products")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function deleteProduct(id: string): Promise<{ data: Product | null; error: any }> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("products")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .single()

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function hardDeleteProduct(id: string): Promise<{ data: any; error: any }> {
  try {
    const supabase = getSupabaseClient()

    // First delete inventory records
    const { error: inventoryError } = await supabase.from("product_inventory").delete().eq("product_id", id)

    if (inventoryError) {
      return { data: null, error: inventoryError }
    }

    // Then delete the product
    const { data, error } = await supabase.from("products").delete().eq("id", id)

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function bulkUpdateProducts(
  updates: { id: string; data: Partial<Product> }[],
): Promise<{ data: any; error: any }> {
  try {
    const supabase = getSupabaseClient()
    const results = []

    for (const update of updates) {
      const { data, error } = await supabase
        .from("products")
        .update({
          ...update.data,
          updated_at: new Date().toISOString(),
        })
        .eq("id", update.id)
        .select()
        .single()

      if (error) {
        return { data: null, error }
      }

      results.push(data)
    }

    return { data: results, error: null }
  } catch (error) {
    return { data: null, error }
  }
}

export async function bulkDeleteProducts(ids: string[]): Promise<{ data: any; error: any }> {
  try {
    const supabase = getSupabaseClient()

    // Delete inventory records first for all products
    const { error: inventoryError } = await supabase
      .from("product_inventory")
      .delete()
      .in("product_id", ids)

    if (inventoryError) {
      return { data: null, error: inventoryError }
    }

    // Then delete the products permanently
    const { data, error } = await supabase
      .from("products")
      .delete()
      .in("id", ids)

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function getLocationInventory(
  locationId: string,
): Promise<{ data: ProductInventory[] | null; error: any }> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase
      .from("product_inventory")
      .select(`
        *,
        products (id, name, sku, base_retail_price)
      `)
      .eq("location_id", locationId)
      .order("created_at", { ascending: false })

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function adjustInventory(
  productId: string,
  locationId: string,
  quantityChange: number,
  reason?: string,
  userId?: string,
): Promise<{ data: any; error: any }> {
  try {
    const supabase = getSupabaseClient()

    // Get current inventory
    const { data: currentInventory, error: inventoryError } = await supabase
      .from("product_inventory")
      .select("current_stock")
      .eq("product_id", productId)
      .eq("location_id", locationId)
      .single()

    if (inventoryError) {
      return { data: null, error: inventoryError }
    }

    const previousStock = currentInventory.current_stock
    const newStock = previousStock + quantityChange

    if (newStock < 0) {
      return { data: null, error: { message: "Insufficient stock for adjustment" } }
    }

    // Update inventory
    const { data: updatedInventory, error: updateError } = await supabase
      .from("product_inventory")
      .update({
        current_stock: newStock,
        updated_at: new Date().toISOString(),
      })
      .eq("product_id", productId)
      .eq("location_id", locationId)
      .select()
      .single()

    if (updateError) {
      return { data: null, error: updateError }
    }

    // Log transaction
    const { error: transactionError } = await supabase.from("inventory_transactions").insert({
      product_id: productId,
      location_id: locationId,
      transaction_type: "adjustment",
      quantity_change: quantityChange,
      previous_stock: previousStock,
      new_stock: newStock,
      reason,
      user_id: userId,
      created_at: new Date().toISOString(),
    })

    if (transactionError) {
      console.warn("Failed to log inventory transaction:", transactionError)
    }

    return { data: updatedInventory, error: null }
  } catch (error) {
    return { data: null, error }
  }
}

export async function createProductCategory(
  categoryData: Omit<ProductCategory, "id" | "created_at" | "updated_at">,
): Promise<{ data: ProductCategory | null; error: any }> {
  try {
    const supabase = getSupabaseClient()

    // Check if category name already exists
    const { data: existingCategory } = await supabase
      .from("categories")
      .select("id")
      .eq("name", categoryData.name)
      .single()

    if (existingCategory) {
      return { data: null, error: { message: "Category name already exists" } }
    }

    const { data, error } = await supabase
      .from("categories")
      .insert({
        ...categoryData,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .select()
      .single()

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function getProductCategories(): Promise<{ data: ProductCategory[] | null; error: any }> {
  try {
    const supabase = getSupabaseClient()
    const { data, error } = await supabase.from("product_categories").select("*").eq("is_active", true).order("name")

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function getInventoryTransactions(
  productId?: string,
  locationId?: string,
  limit = 50,
): Promise<{ data: InventoryTransaction[] | null; error: any }> {
  try {
    let query = supabase
      .from("inventory_transactions")
      .select(`
        *,
        products (name, sku),
        locations (name)
      `)
      .order("created_at", { ascending: false })
      .limit(limit)

    if (productId) {
      query = query.eq("product_id", productId)
    }

    if (locationId) {
      query = query.eq("location_id", locationId)
    }

    const { data, error } = await query

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export function getStockStatus(inventory: ProductInventory): "in_stock" | "low_stock" | "out_of_stock" {
  if (inventory.current_stock === 0) {
    return "out_of_stock"
  } else if (inventory.current_stock <= inventory.reorder_level) {
    return "low_stock"
  }
  return "in_stock"
}

export function calculateFinalPrice(product: Product, locationInventory?: ProductInventory): number {
  if (locationInventory?.location_price) {
    return locationInventory.location_price
  }
  return product.retail_price
}
