import { createClient } from "@supabase/supabase-js"

const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!)

export interface Product {
  id: string
  name: string
  description?: string
  sku: string
  category_id?: string
  retail_price: number
  cost_price?: number
  is_active: boolean
  created_at: string
  updated_at: string
  product_inventory?: ProductInventory[]
  categories?: ProductCategory
}

export interface ProductInventory {
  id: string
  product_id: string
  location_id: string
  current_stock: number
  reorder_level: number
  unit_cost?: number
  location_price?: number
  last_restocked?: string
  created_at: string
  updated_at: string
}

export interface ProductCategory {
  id: string
  name: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at: string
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

export async function getProducts(filters?: {
  location_id?: string
  category_id?: string
  is_active?: boolean
  search?: string
}): Promise<{ data: Product[] | null; error: any }> {
  try {
    let query = supabase.from("products").select(`
        *,
        categories (id, name),
        product_inventory (
          id,
          location_id,
          current_stock,
          reorder_level,
          location_price
        )
      `)

    if (filters?.is_active !== undefined) {
      query = query.eq("is_active", filters.is_active)
    }

    if (filters?.category_id) {
      query = query.eq("category_id", filters.category_id)
    }

    if (filters?.search) {
      query = query.or(`name.ilike.%${filters.search}%,sku.ilike.%${filters.search}%`)
    }

    const { data, error } = await query.order("created_at", { ascending: false })

    // Filter by location if specified
    if (filters?.location_id && data) {
      const filteredData = data.filter((product) =>
        product.product_inventory?.some((inv) => inv.location_id === filters.location_id),
      )
      return { data: filteredData, error }
    }

    return { data, error }
  } catch (error) {
    return { data: null, error }
  }
}

export async function getProduct(id: string): Promise<{ data: Product | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        categories (id, name),
        product_inventory (
          id,
          location_id,
          current_stock,
          reorder_level,
          unit_cost,
          location_price,
          last_restocked,
          locations (name)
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
  productData: Omit<Product, "id" | "created_at" | "updated_at">,
): Promise<{ data: Product | null; error: any }> {
  try {
    const { data, error } = await supabase
      .from("products")
      .insert({
        ...productData,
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

export async function updateProduct(
  id: string,
  updates: Partial<Product>,
): Promise<{ data: Product | null; error: any }> {
  try {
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
    const { data, error } = await supabase
      .from("products")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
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
    const { data, error } = await supabase
      .from("product_inventory")
      .select(`
        *,
        products (id, name, sku, retail_price)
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
    const { data, error } = await supabase.from("categories").select("*").eq("is_active", true).order("name")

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
