"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Loader2, Database, CheckCircle, AlertTriangle, Package, ShoppingBag } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import {
  getAvailableTreatments,
  getAvailableProducts,
  getActiveLocations,
  getPackages,
  getProductInventoryByLocation,
  checkProductAvailability,
} from "@/lib/comprehensive-packages"
import { createClient } from "@/lib/supabase"

interface DatabaseTest {
  name: string
  status: "pending" | "success" | "error"
  message: string
  data?: any
}

export default function TestPackagesPage() {
  const [tests, setTests] = useState<DatabaseTest[]>([
    { name: "Database Schema", status: "pending", message: "Testing..." },
    { name: "Load Treatments", status: "pending", message: "Testing..." },
    { name: "Load Products", status: "pending", message: "Testing..." },
    { name: "Load Locations", status: "pending", message: "Testing..." },
    { name: "Load Packages", status: "pending", message: "Testing..." },
    { name: "Product Inventory", status: "pending", message: "Testing..." },
  ])

  const [showCreation, setShowCreation] = useState(false)
  const [testing, setTesting] = useState(false)
  const [inventoryDetails, setInventoryDetails] = useState<any>(null)
  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [locations, setLocations] = useState<any[]>([])

  const updateTest = (name: string, status: "success" | "error", message: string, data?: any) => {
    setTests((prev) => prev.map((test) => (test.name === name ? { ...test, status, message, data } : test)))
  }

  const inspectDatabaseSchema = async () => {
    try {
      console.log("🔍 Inspecting database schema...")
      const supabase = createClient()

      const schemaResults: any = {}

      // Test each table individually to see what exists
      const tablesToTest = [
        "treatments",
        "products",
        "locations",
        "packages",
        "package_treatments",
        "package_products",
        "package_locations",
        "product_inventory",
        "location_treatments",
      ]

      for (const table of tablesToTest) {
        try {
          console.log(`🔍 Testing table: ${table}`)
          const { data, error } = await supabase.from(table).select("*").limit(1)

          if (error) {
            schemaResults[table] = {
              exists: false,
              error: error.message,
              code: error.code,
            }
          } else {
            schemaResults[table] = {
              exists: true,
              recordCount: data?.length || 0,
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

      updateTest("Database Schema", "success", "Schema inspection complete", schemaResults)
      return schemaResults
    } catch (error) {
      console.error("❌ Database schema inspection failed:", error)
      updateTest(
        "Database Schema",
        "error",
        `Schema inspection failed: ${error instanceof Error ? error.message : "Unknown error"}`,
      )
      return null
    }
  }

  const runDatabaseTests = async () => {
    setTesting(true)
    console.log("🧪 Starting database integration tests...")

    try {
      // Test 0: Inspect Database Schema
      console.log("🔄 Inspecting database schema...")
      const schemaResults = await inspectDatabaseSchema()

      if (!schemaResults) {
        console.error("❌ Could not inspect database schema")
        setTesting(false)
        return
      }

      // Test 1: Load Treatments
      console.log("🔄 Testing treatments...")
      try {
        const treatments = await getAvailableTreatments()
        updateTest("Load Treatments", "success", `Loaded ${treatments.length} treatments`, treatments)
        console.log("✅ Treatments test passed:", treatments.length)
      } catch (error) {
        updateTest("Load Treatments", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Treatments test failed:", error)
      }

      // Test 2: Load Products
      console.log("🔄 Testing products...")
      try {
        const products = await getAvailableProducts()
        updateTest("Load Products", "success", `Loaded ${products.length} products`, products)
        console.log("✅ Products test passed:", products.length)
      } catch (error) {
        updateTest("Load Products", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Products test failed:", error)
      }

      // Test 3: Load Locations
      console.log("🔄 Testing locations...")
      try {
        const locationsData = await getActiveLocations()
        updateTest("Load Locations", "success", `Loaded ${locationsData.length} locations`, locationsData)
        setLocations(locationsData)
        if (locationsData.length > 0) {
          setSelectedLocation(locationsData[0].id)
        }
        console.log("✅ Locations test passed:", locationsData.length)
      } catch (error) {
        updateTest("Load Locations", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Locations test failed:", error)
      }

      // Test 4: Load Packages
      console.log("🔄 Testing packages...")
      try {
        const packagesData = await getPackages({ isActive: true })
        updateTest("Load Packages", "success", `Loaded ${packagesData.length} packages`, packagesData)
        console.log("✅ Packages test passed:", packagesData.length)
      } catch (error) {
        updateTest("Load Packages", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Packages test failed:", error)
      }

      // Test 5: Product Inventory
      console.log("🔄 Testing product inventory...")
      try {
        // Test basic inventory access
        const supabase = createClient()
        const { data: inventoryTest, error: inventoryError } = await supabase
          .from("product_inventory")
          .select(`
            *,
            products (
              id,
              name,
              sku,
              base_retail_price
            ),
            locations (
              id,
              name
            )
          `)
          .limit(5)

        if (inventoryError) {
          console.error("❌ Product inventory error:", inventoryError)
          updateTest(
            "Product Inventory",
            "error",
            `Product inventory test failed. Please check your product_inventory table structure.`,
          )
        } else {
          console.log("✅ Product inventory test passed:", inventoryTest?.length || 0)
          updateTest(
            "Product Inventory",
            "success",
            `Product inventory system working correctly. Found ${inventoryTest?.length || 0} inventory records.`,
            {
              inventoryRecords: inventoryTest?.length || 0,
              sampleData: inventoryTest?.slice(0, 3) || [],
            },
          )
          setInventoryDetails({
            inventoryRecords: inventoryTest?.length || 0,
            sampleData: inventoryTest?.slice(0, 3) || [],
          })
        }
      } catch (error) {
        updateTest("Product Inventory", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Product inventory test failed:", error)
      }

      console.log("🧪 Database tests completed")

      const allPassed = tests.every((test) => test.status === "success")
      if (allPassed) {
        toast({
          title: "Database Tests Passed",
          description: "All database connections are working correctly",
        })
      }
    } catch (error) {
      console.error("❌ Database test suite failed:", error)
      toast({
        title: "Database Tests Failed",
        description: "There was an error running the database tests",
        variant: "destructive",
      })
    } finally {
      setTesting(false)
    }
  }

  const testLocationInventory = async () => {
    if (!selectedLocation) return

    try {
      console.log("🔄 Testing location inventory for:", selectedLocation)
      const inventory = await getProductInventoryByLocation(selectedLocation)
      console.log("✅ Location inventory loaded:", inventory.length)

      toast({
        title: "Inventory Test",
        description: `Found ${inventory.length} products in inventory for selected location`,
      })

      // Test product availability check
      if (inventory.length > 0) {
        const testProducts = inventory.slice(0, 2).map((inv) => ({
          product_id: inv.product_id,
          quantity: Math.min(inv.current_stock + 1, 2), // Request more than available for one item
        }))

        const availability = await checkProductAvailability(selectedLocation, testProducts)
        console.log("✅ Product availability check:", availability)

        setInventoryDetails((prev: any) => ({
          ...prev,
          locationTest: {
            inventory: inventory.length,
            availability,
          },
        }))
      }
    } catch (error) {
      console.error("❌ Location inventory test failed:", error)
      toast({
        title: "Inventory Test Failed",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    }
  }

  useEffect(() => {
    runDatabaseTests()
  }, [])

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "error":
        return <AlertTriangle className="h-4 w-4 text-red-600" />
      default:
        return <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "success":
        return "bg-green-50 border-green-200"
      case "error":
        return "bg-red-50 border-red-200"
      default:
        return "bg-blue-50 border-blue-200"
    }
  }

  const allTestsPassed = tests.every((test) => test.status === "success")
  const inventoryTestPassed = tests.find((test) => test.name === "Product Inventory")?.status === "success"

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Package System Database Integration Test</h1>
        <p className="text-muted-foreground">Testing database connections and package creation functionality</p>
      </div>

      <Tabs defaultValue="tests" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="tests">Database Tests</TabsTrigger>
          <TabsTrigger value="schema">Schema</TabsTrigger>
          <TabsTrigger value="inventory">Inventory Details</TabsTrigger>
          <TabsTrigger value="creation" disabled={!allTestsPassed}>
            Package Creation
          </TabsTrigger>
        </TabsList>

        <TabsContent value="tests" className="space-y-6">
          {/* Database Tests */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Database Connection Tests
              </CardTitle>
              <CardDescription>Verifying all database tables and functions are working correctly</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {tests.map((test, index) => (
                  <div key={index} className={`p-4 rounded-lg border ${getStatusColor(test.status)}`}>
                    <div className="flex items-center gap-2 mb-2">
                      {getStatusIcon(test.status)}
                      <span className="font-medium">{test.name}</span>
                    </div>
                    <div className="text-sm text-muted-foreground mb-2">{test.message}</div>
                    {test.data && (
                      <div className="text-xs">
                        <Badge variant="outline">
                          {Array.isArray(test.data) ? `${test.data.length} records` : "Data loaded"}
                        </Badge>
                      </div>
                    )}
                  </div>
                ))}
              </div>

              <div className="flex gap-4">
                <Button onClick={runDatabaseTests} disabled={testing}>
                  {testing ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin mr-2" />
                      Testing...
                    </>
                  ) : (
                    "Rerun Tests"
                  )}
                </Button>
              </div>

              {allTestsPassed ? (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>All database tests passed! The package system is ready to use.</AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Some database tests failed. Please check your database configuration and table structure.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Sample Data Display */}
          {allTestsPassed && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {tests.map((test, index) => {
                if (test.status !== "success" || !test.data) return null

                return (
                  <Card key={index}>
                    <CardHeader>
                      <CardTitle className="text-lg">{test.name}</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        {Array.isArray(test.data) ? (
                          <>
                            {test.data.slice(0, 3).map((item: any, itemIndex: number) => (
                              <div key={itemIndex} className="p-2 bg-muted rounded text-sm">
                                <div className="font-medium">{item.name}</div>
                                {item.base_price && <div className="text-muted-foreground">${item.base_price}</div>}
                                {item.base_retail_price && (
                                  <div className="text-muted-foreground">${item.base_retail_price}</div>
                                )}
                                {item.city && item.state && (
                                  <div className="text-muted-foreground">
                                    {item.city}, {item.state}
                                  </div>
                                )}
                              </div>
                            ))}
                            {test.data.length > 3 && (
                              <div className="text-xs text-muted-foreground text-center">
                                ...and {test.data.length - 3} more
                              </div>
                            )}
                          </>
                        ) : (
                          <div className="p-2 bg-muted rounded text-sm">
                            <pre className="text-xs">{JSON.stringify(test.data, null, 2)}</pre>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                )
              })}
            </div>
          )}
        </TabsContent>

        <TabsContent value="schema" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Database className="h-5 w-5" />
                Database Schema Inspection
              </CardTitle>
              <CardDescription>Detailed view of database tables and their structure</CardDescription>
            </CardHeader>
            <CardContent>
              {(() => {
                const schemaTest = tests.find((test) => test.name === "Database Schema")
                if (!schemaTest || schemaTest.status === "pending") {
                  return (
                    <div className="text-center py-8">
                      <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
                      <p>Inspecting database schema...</p>
                    </div>
                  )
                }

                if (schemaTest.status === "error") {
                  return (
                    <Alert variant="destructive">
                      <AlertTriangle className="h-4 w-4" />
                      <AlertDescription>{schemaTest.message}</AlertDescription>
                    </Alert>
                  )
                }

                if (!schemaTest.data) {
                  return <p>No schema data available</p>
                }

                return (
                  <div className="space-y-4">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                      {Object.entries(schemaTest.data).map(([tableName, tableInfo]: [string, any]) => (
                        <Card key={tableName} className={tableInfo.exists ? "border-green-200" : "border-red-200"}>
                          <CardHeader className="pb-2">
                            <CardTitle className="text-sm flex items-center gap-2">
                              {tableInfo.exists ? (
                                <CheckCircle className="h-4 w-4 text-green-600" />
                              ) : (
                                <AlertTriangle className="h-4 w-4 text-red-600" />
                              )}
                              {tableName}
                            </CardTitle>
                          </CardHeader>
                          <CardContent className="pt-0">
                            {tableInfo.exists ? (
                              <div className="space-y-2">
                                <div className="text-xs text-muted-foreground">Records: {tableInfo.recordCount}</div>
                                {tableInfo.sampleRecord && (
                                  <div className="text-xs">
                                    <div className="font-medium mb-1">Sample columns:</div>
                                    <div className="bg-muted p-2 rounded text-xs">
                                      {Object.keys(tableInfo.sampleRecord)
                                        .slice(0, 5)
                                        .map((col) => (
                                          <div key={col} className="truncate">
                                            {col}: {typeof tableInfo.sampleRecord[col]}
                                          </div>
                                        ))}
                                      {Object.keys(tableInfo.sampleRecord).length > 5 && (
                                        <div className="text-muted-foreground">
                                          ...and {Object.keys(tableInfo.sampleRecord).length - 5} more
                                        </div>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>
                            ) : (
                              <div className="space-y-1">
                                <div className="text-xs text-red-600">Table not found</div>
                                {tableInfo.error && (
                                  <div className="text-xs text-muted-foreground">Error: {tableInfo.error}</div>
                                )}
                                {tableInfo.code && (
                                  <div className="text-xs text-muted-foreground">Code: {tableInfo.code}</div>
                                )}
                              </div>
                            )}
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                )
              })()}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="inventory" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShoppingBag className="h-5 w-5" />
                Product Inventory Testing
              </CardTitle>
              <CardDescription>Test product inventory validation and availability checking</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {!inventoryTestPassed ? (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Product inventory test failed. Please check your product_inventory table structure.
                  </AlertDescription>
                </Alert>
              ) : (
                <>
                  <Alert>
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription>Product inventory system is working correctly!</AlertDescription>
                  </Alert>

                  {inventoryDetails && (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Inventory Overview</CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="space-y-2">
                            <div className="flex justify-between">
                              <span>Inventory Records:</span>
                              <Badge>{inventoryDetails.inventoryRecords}</Badge>
                            </div>
                            {inventoryDetails.sampleData && inventoryDetails.sampleData.length > 0 && (
                              <div className="mt-4">
                                <div className="text-sm font-medium mb-2">Sample Data:</div>
                                <div className="text-xs bg-muted p-2 rounded">
                                  {inventoryDetails.sampleData.map((item: any, index: number) => (
                                    <div key={index} className="mb-2">
                                      <div className="font-medium">{item.products?.name || "Unknown Product"}</div>
                                      <div>Stock: {item.current_stock}</div>
                                      <div>Location: {item.locations?.name || "Unknown Location"}</div>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        </CardContent>
                      </Card>

                      <Card>
                        <CardHeader>
                          <CardTitle className="text-lg">Location Test</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div>
                            <label className="text-sm font-medium">Test Location:</label>
                            <select
                              value={selectedLocation}
                              onChange={(e) => setSelectedLocation(e.target.value)}
                              className="w-full mt-1 p-2 border rounded"
                            >
                              {locations.map((location) => (
                                <option key={location.id} value={location.id}>
                                  {location.name} - {location.city}, {location.state}
                                </option>
                              ))}
                            </select>
                          </div>

                          <Button onClick={testLocationInventory} disabled={!selectedLocation}>
                            Test Location Inventory
                          </Button>

                          {inventoryDetails.locationTest && (
                            <div className="space-y-2">
                              <div className="text-sm font-medium">Location Test Results:</div>
                              <div className="text-xs bg-muted p-2 rounded">
                                <div>Products in inventory: {inventoryDetails.locationTest.inventory}</div>
                                <div className="mt-2">Availability check:</div>
                                <pre className="mt-1">
                                  {JSON.stringify(inventoryDetails.locationTest.availability, null, 2)}
                                </pre>
                              </div>
                            </div>
                          )}
                        </CardContent>
                      </Card>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="creation" className="space-y-6">
          {allTestsPassed ? (
            <div className="space-y-4">
              <div className="text-center">
                <h2 className="text-2xl font-bold">Create New Package</h2>
                <p className="text-muted-foreground">All database tests passed - you can now create packages</p>
              </div>
              <Card>
                <CardContent className="text-center py-12">
                  <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-medium mb-2">Package Creation Available</h3>
                  <p className="text-muted-foreground mb-4">Database tests passed successfully</p>
                  <Button onClick={() => setShowCreation(true)}>Open Package Creation</Button>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">Package Creation Unavailable</h3>
                <p className="text-muted-foreground">Please ensure all database tests pass before creating packages</p>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
