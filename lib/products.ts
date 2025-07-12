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
  category?: ProductCategory
  product_inventory?: ProductInventory[]
}

export interface ProductCategory {
  id: string
  name: string
  description?: string
  is_active: boolean
  created_at: string
  updated_at: string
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
  location?: {
    id: string
    name: string
    slug: string
  }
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
  created_by?: string
  created_at: string
}

export async function getProducts(filters?: {
  location_id?: string
  category_id?: string
  is_active?: boolean
  search?: string
  stock_status?: "in_stock" | "low_stock" | "out_of_stock"
}) {
  try {
    let query = supabase.from("products").select(`
        *,
        category:product_categories (
          id,
          name
        ),
        product_inventory (
          id,
          location_id,
          current_stock,
          reorder_level,
          location_price,
          location:locations (
            id,
            name,
            slug
          )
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

    if (filters?.location_id) {
      query = query.eq("product_inventory.location_id", filters.location_id)
    }

    const { data, error } = await query.order("created_at", { ascending: false })

    if (error) throw error

    let products = data as Product[]

    // Filter by stock status if specified
    if (filters?.stock_status) {
      products = products.filter((product) => {
        const totalStock = product.product_inventory?.reduce((sum, inv) => sum + inv.current_stock, 0) || 0
        const lowStockCount =
          product.product_inventory?.filter((inv) => inv.current_stock <= inv.reorder_level).length || 0

        switch (filters.stock_status) {
          case "out_of_stock":
            return totalStock === 0
          case "low_stock":
            return totalStock > 0 && lowStockCount > 0
          case "in_stock":
            return totalStock > 0 && lowStockCount === 0
          default:
            return true
        }
      })
    }

    return products
  } catch (error) {
    console.error("Error fetching products:", error)
    throw error
  }
}

export async function getProduct(id: string) {
  try {
    const { data, error } = await supabase
      .from("products")
      .select(`
        *,
        category:product_categories (
          id,
          name,
          description
        ),
        product_inventory (
          id,
          location_id,
          current_stock,
          reorder_level,
          unit_cost,
          location_price,
          last_restocked,
          location:locations (
            id,
            name,
            slug
          )
        )
      `)
      .eq("id", id)
      .single()

    if (error) throw error
    return data as Product
  } catch (error) {
    console.error("Error fetching product:", error)
    throw error
  }
}

export async function createProduct(productData: {
  name: string
  description?: string
  sku: string
  category_id?: string
  retail_price: number
  cost_price?: number
  location_inventory?: Array<{
    location_id: string
    initial_stock: number
    reorder_level: number
    unit_cost?: number
    location_price?: number
  }>
}) {
  try {
    const { data: newProduct, error: productError } = await supabase
      .from("products")
      .insert({
        name: productData.name,
        description: productData.description,
        sku: productData.sku,
        category_id: productData.category_id,
        retail_price: productData.retail_price,
        cost_price: productData.cost_price,
        is_active: true,
      })
      .select()
      .single()

    if (productError) throw productError

    // Create inventory records for specified locations
    if (productData.location_inventory && productData.location_inventory.length > 0) {
      const inventoryInserts = productData.location_inventory.map((inv) => ({
        product_id: newProduct.id,
        location_id: inv.location_id,
        current_stock: inv.initial_stock,
        reorder_level: inv.reorder_level,
        unit_cost: inv.unit_cost,
        location_price: inv.location_price,
      }))

      const { error: inventoryError } = await supabase.from("product_inventory").insert(inventoryInserts)

      if (inventoryError) throw inventoryError
    }

    return newProduct
  } catch (error) {
    console.error("Error creating product:", error)
    throw error
  }
}

export async function updateProduct(id: string, updates: Partial<Product>) {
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

    if (error) throw error
    return data
  } catch (error) {
    console.error("Error updating product:", error)
    throw error
  }
}

export async function deleteProduct(id: string) {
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

    if (error) throw error
    return data
  } catch (error) {
    console.error("Error deleting product:", error)
    throw error
  }
}

export async function hardDeleteProduct(id: string) {
  try {
    // First delete inventory records
    const { error: inventoryError } = await supabase.from("product_inventory").delete().eq("product_id", id)

    if (inventoryError) throw inventoryError

    // Then delete the product
    const { data, error } = await supabase.from("products").delete().eq("id", id).select()

    if (error) throw error
    return data
  } catch (error) {
    console.error("Error hard deleting product:", error)
    throw error
  }
}

export async function bulkUpdateProducts(updates: Array<{ id: string; data: Partial<Product> }>) {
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

      if (error) throw error
      results.push(data)
    }

    return results
  } catch (error) {
    console.error("Error bulk updating products:", error)
    throw error
  }
}

export async function bulkDeleteProducts(ids: string[]) {
  try {
    const { data, error } = await supabase
      .from("products")
      .update({
        is_active: false,
        updated_at: new Date().toISOString(),
      })
      .in("id", ids)
      .select()

    if (error) throw error
    return data
  } catch (error) {
    console.error("Error bulk deleting products:", error)
    throw error
  }
}

export async function getLocationInventory(locationId: string) {
  try {
    const { data, error } = await supabase
      .from("product_inventory")
      .select(`
        *,
        product:products (
          id,
          name,
          sku,
          retail_price,
          category:product_categories (
            name
          )
        )
      `)
      .eq("location_id", locationId)
      .order("created_at", { ascending: false })

    if (error) throw error
    return data
  } catch (error) {
    console.error("Error fetching location inventory:", error)
    throw error
  }
}

export async function adjustInventory(
  productId: string,
  locationId: string,
  quantityChange: number,
  reason?: string,
  userId?: string,
) {
  try {
    // Get current inventory
    const { data: currentInventory, error: fetchError } = await supabase
      .from("product_inventory")
      .select("current_stock")
      .eq("product_id", productId)
      .eq("location_id", locationId)
      .single()

    if (fetchError) throw fetchError

    const previousStock = currentInventory.current_stock
    const newStock = Math.max(0, previousStock + quantityChange)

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

    if (updateError) throw updateError

    // Log transaction
    const { error: transactionError } = await supabase.from("inventory_transactions").insert({
      product_id: productId,
      location_id: locationId,
      transaction_type: "adjustment",
      quantity_change: quantityChange,
      previous_stock: previousStock,
      new_stock: newStock,
      reason: reason,
      created_by: userId,
    })

    if (transactionError) throw transactionError

    return updatedInventory
  } catch (error) {
    console.error("Error adjusting inventory:", error)
    throw error
  }
}

export async function createProductCategory(categoryData: {
  name: string
  description?: string
}) {
  try {
    const { data, error } = await supabase
      .from("product_categories")
      .insert({
        name: categoryData.name,
        description: categoryData.description,
        is_active: true,
      })
      .select()
      .single()

    if (error) throw error
    return data
  } catch (error) {
    console.error("Error creating product category:", error)
    throw error
  }
}

export async function getProductCategories() {
  try {
    const { data, error } = await supabase.from("product_categories").select("*").eq("is_active", true).order("name")

    if (error) throw error
    return data as ProductCategory[]
  } catch (error) {
    console.error("Error fetching product categories:", error)
    throw error
  }
}
