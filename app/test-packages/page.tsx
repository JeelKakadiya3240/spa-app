"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Loader2, Database, CheckCircle, AlertTriangle, Package, ShoppingBag, Info, Eye, Search } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"

interface DatabaseTest {
  name: string
  status: "pending" | "success" | "error"
  message: string
  data?: any
  details?: any
}

interface InventoryDebugInfo {
  tableExists: boolean
  totalRecords: number
  sampleRecords: any[]
  columnInfo: any[]
  joinTests: {
    productsJoin: { success: boolean; records: number; error?: string }
    locationsJoin: { success: boolean; records: number; error?: string }
    fullJoin: { success: boolean; records: number; error?: string }
  }
  locationBreakdown: { [locationId: string]: { name: string; productCount: number; totalStock: number } }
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

  const [testing, setTesting] = useState(false)
  const [inventoryDetails, setInventoryDetails] = useState<any>(null)
  const [selectedLocation, setSelectedLocation] = useState<string>("")
  const [locations, setLocations] = useState<any[]>([])
  const [inventoryDebugInfo, setInventoryDebugInfo] = useState<InventoryDebugInfo | null>(null)
  const [showLocationModal, setShowLocationModal] = useState(false)
  const [selectedLocationDetails, setSelectedLocationDetails] = useState<any>(null)
  const [loadingLocationDetails, setLoadingLocationDetails] = useState(false)

  const updateTest = (name: string, status: "success" | "error", message: string, data?: any, details?: any) => {
    setTests((prev) => prev.map((test) => (test.name === name ? { ...test, status, message, data, details } : test)))
  }

  const inspectDatabaseSchema = async () => {
    try {
      console.log("🔍 Inspecting database schema...")

      const response = await fetch("/api/test-database")
      const schemaResults = await response.json()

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

  const deepInventoryDebug = async () => {
    try {
      console.log("🔍 Deep debugging product inventory...")

      const response = await fetch("/api/test-database?type=inventory")
      const debugInfo = await response.json()

      setInventoryDebugInfo(debugInfo)
      return debugInfo
    } catch (error) {
      console.error("❌ Deep inventory debug failed:", error)
      return null
    }
  }

  const loadLocationSpecificDetails = async (locationId: string) => {
    setLoadingLocationDetails(true)
    try {
      console.log(`🔄 Loading details for location: ${locationId}`)

      const response = await fetch(`/api/test-database?type=location&locationId=${locationId}`)
      const details = await response.json()

      setSelectedLocationDetails(details)
      console.log("✅ Location details loaded:", details)
    } catch (error) {
      console.error("❌ Failed to load location details:", error)
      toast({
        title: "Error Loading Location Details",
        description: error instanceof Error ? error.message : "Unknown error",
        variant: "destructive",
      })
    } finally {
      setLoadingLocationDetails(false)
    }
  }

  const runDatabaseTests = async () => {
    setTesting(true)
    console.log("🧪 Starting comprehensive database integration tests...")

    try {
      // Test 0: Inspect Database Schema
      console.log("🔄 Step 1: Inspecting database schema...")
      const schemaResults = await inspectDatabaseSchema()

      if (!schemaResults) {
        console.error("❌ Could not inspect database schema")
        setTesting(false)
        return
      }

      // Test 1: Load Treatments with better error handling
      console.log("🔄 Step 2: Testing treatments...")
      try {
        const response = await fetch("/api/test-database?type=treatments")
        const result = await response.json()

        if (result.success) {
          updateTest("Load Treatments", "success", `Loaded ${result.data?.length || 0} treatments`, result.data)
          console.log("✅ Treatments test passed:", result.data?.length || 0)
        } else {
          updateTest("Load Treatments", "error", result.message || "Failed to load treatments")
          console.error("❌ Treatments test failed:", result.message)
        }
      } catch (error) {
        updateTest("Load Treatments", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Treatments test failed:", error)
      }

      // Test 2: Load Products
      console.log("🔄 Step 3: Testing products...")
      try {
        const response = await fetch("/api/test-database?type=products")
        const result = await response.json()

        if (result.success) {
          updateTest("Load Products", "success", `Loaded ${result.data?.length || 0} products`, result.data)
          console.log("✅ Products test passed:", result.data?.length || 0)
        } else {
          updateTest("Load Products", "error", result.message || "Failed to load products")
          console.error("❌ Products test failed:", result.message)
        }
      } catch (error) {
        updateTest("Load Products", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Products test failed:", error)
      }

      // Test 3: Load Locations
      console.log("🔄 Step 4: Testing locations...")
      try {
        const response = await fetch("/api/test-database?type=locations")
        const result = await response.json()

        if (result.success) {
          updateTest("Load Locations", "success", `Loaded ${result.data?.length || 0} locations`, result.data)
          setLocations(result.data || [])
          if (result.data && result.data.length > 0) {
            setSelectedLocation(result.data[0].id)
          }
          console.log("✅ Locations test passed:", result.data?.length || 0)
        } else {
          updateTest("Load Locations", "error", result.message || "Failed to load locations")
          console.error("❌ Locations test failed:", result.message)
        }
      } catch (error) {
        updateTest("Load Locations", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Locations test failed:", error)
      }

      // Test 4: Load Packages with better error handling
      console.log("🔄 Step 5: Testing packages...")
      try {
        const response = await fetch("/api/test-database?type=packages")
        const result = await response.json()

        if (result.success) {
          updateTest("Load Packages", "success", `Loaded ${result.data?.length || 0} packages`, result.data)
          console.log("✅ Packages test passed:", result.data?.length || 0)
        } else {
          updateTest("Load Packages", "error", result.message || "Failed to load packages")
          console.error("❌ Packages test failed:", result.message)
        }
      } catch (error) {
        updateTest("Load Packages", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Packages test failed:", error)
      }

      // Test 5: Product Inventory (Enhanced)
      console.log("🔄 Step 6: Testing product inventory with deep debugging...")
      try {
        const response = await fetch("/api/test-database?type=inventory-test")
        const result = await response.json()

        // Run deep debugging
        const debugInfo = await deepInventoryDebug()

        if (result.success && debugInfo?.tableExists) {
          updateTest("Product Inventory", "success", result.message, result.data, debugInfo)
          setInventoryDetails(result.data)
          console.log("✅ Product inventory test passed with comprehensive debugging")
        } else {
          updateTest(
            "Product Inventory",
            "error",
            result.message || "Product inventory test failed during deep debugging",
            result.data,
            debugInfo,
          )
          console.error("❌ Product inventory test failed:", result.message)
        }
      } catch (error) {
        updateTest("Product Inventory", "error", `Error: ${error instanceof Error ? error.message : "Unknown error"}`)
        console.error("❌ Product inventory test failed:", error)
      }

      console.log("🧪 Database tests completed")

      const passedTests = tests.filter((test) => test.status === "success").length
      const totalTests = tests.length

      if (passedTests === totalTests) {
        toast({
          title: "All Database Tests Passed!",
          description: `Successfully completed ${passedTests}/${totalTests} tests`,
        })
      } else {
        toast({
          title: `Database Tests: ${passedTests}/${totalTests} Passed`,
          description: "Some tests failed. Check the details for more information.",
          variant: "destructive",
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

      const response = await fetch(`/api/test-database?type=location-inventory&locationId=${selectedLocation}`)
      const result = await response.json()

      if (result.success) {
        console.log("✅ Location inventory loaded:", result.data?.length || 0)

        // Load comprehensive location details
        await loadLocationSpecificDetails(selectedLocation)

        toast({
          title: "Location Inventory Test",
          description: `Found ${result.data?.length || 0} products in inventory for selected location`,
        })

        setInventoryDetails((prev: any) => ({
          ...prev,
          locationTest: {
            inventory: result.data?.length || 0,
            availability: result.availability,
            testProducts: result.testProducts,
          },
        }))
      } else {
        throw new Error(result.message || "Failed to test location inventory")
      }
    } catch (error) {
      console.error("❌ Location inventory test failed:", error)
      toast({
        title: "Location Inventory Test Failed",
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
  const inventoryTestDetails = tests.find((test) => test.name === "Product Inventory")?.details

  return (
    <div className="container mx-auto py-8 space-y-8">
      <div className="text-center space-y-4">
        <h1 className="text-3xl font-bold">Enhanced Package System Database Integration Test</h1>
        <p className="text-muted-foreground">
          Comprehensive testing with detailed debugging and location-specific inventory analysis
        </p>
      </div>

      <Tabs defaultValue="tests" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="tests">Database Tests</TabsTrigger>
          <TabsTrigger value="schema">Schema Debug</TabsTrigger>
          <TabsTrigger value="inventory">Inventory Debug</TabsTrigger>
          <TabsTrigger value="locations">Location Analysis</TabsTrigger>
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
                <Badge variant={allTestsPassed ? "default" : "destructive"}>
                  {tests.filter((t) => t.status === "success").length}/{tests.length} Passed
                </Badge>
              </CardTitle>
              <CardDescription>Comprehensive verification of all database tables and functions</CardDescription>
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
                      <div className="text-xs mb-2">
                        <Badge variant="outline">
                          {Array.isArray(test.data) ? `${test.data.length} records` : "Data loaded"}
                        </Badge>
                      </div>
                    )}
                    {test.details && (
                      <div className="text-xs">
                        <Badge variant="secondary">
                          <Info className="h-3 w-3 mr-1" />
                          Debug Info Available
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
                      Running Tests...
                    </>
                  ) : (
                    "Rerun All Tests"
                  )}
                </Button>

                <Button variant="outline" onClick={deepInventoryDebug} disabled={testing}>
                  <Search className="h-4 w-4 mr-2" />
                  Debug Inventory Only
                </Button>
              </div>

              {allTestsPassed ? (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>
                    🎉 All database tests passed! The package system is fully operational and ready to use.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Some database tests failed. Please review the detailed information in the debugging tabs below.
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
                                <div className="font-medium">{item.name || item.id}</div>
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
                            <pre className="text-xs overflow-auto">{JSON.stringify(test.data, null, 2)}</pre>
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
                Database Schema Inspection & Debug
              </CardTitle>
              <CardDescription>Detailed analysis of database tables, structure, and relationships</CardDescription>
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

                const existingTables = Object.entries(schemaTest.data).filter(([_, info]: [string, any]) => info.exists)
                const missingTables = Object.entries(schemaTest.data).filter(([_, info]: [string, any]) => !info.exists)

                return (
                  <div className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card className="border-green-200">
                        <CardHeader>
                          <CardTitle className="text-lg text-green-800">
                            <CheckCircle className="h-5 w-5 inline mr-2" />
                            Existing Tables ({existingTables.length})
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <div className="grid gap-4">
                            {existingTables.map(([tableName, tableInfo]: [string, any]) => (
                              <div key={tableName} className="p-3 bg-green-50 rounded border border-green-200">
                                <div className="font-medium text-green-800">{tableName}</div>
                                <div className="text-sm text-green-600">Records: {tableInfo.recordCount}</div>
                                {tableInfo.sampleRecord && (
                                  <details className="mt-2">
                                    <summary className="text-xs cursor-pointer text-green-700">View structure</summary>
                                    <div className="mt-1 p-2 bg-green-100 rounded text-xs">
                                      {Object.keys(tableInfo.sampleRecord).map((col, idx) => (
                                        <div key={idx} className="truncate">
                                          <span className="font-mono">{col}</span>: {typeof tableInfo.sampleRecord[col]}
                                        </div>
                                      ))}
                                    </div>
                                  </details>
                                )}
                              </div>
                            ))}
                          </div>
                        </CardContent>
                      </Card>

                      {missingTables.length > 0 && (
                        <Card className="border-red-200">
                          <CardHeader>
                            <CardTitle className="text-lg text-red-800">
                              <AlertTriangle className="h-5 w-5 inline mr-2" />
                              Missing Tables ({missingTables.length})
                            </CardTitle>
                          </CardHeader>
                          <CardContent>
                            <div className="space-y-3">
                              {missingTables.map(([tableName, tableInfo]: [string, any]) => (
                                <div key={tableName} className="p-3 bg-red-50 rounded border border-red-200">
                                  <div className="font-medium text-red-800">{tableName}</div>
                                  <div className="text-sm text-red-600">Error: {tableInfo.error}</div>
                                  {tableInfo.code && <div className="text-xs text-red-500">Code: {tableInfo.code}</div>}
                                  {tableInfo.hint && <div className="text-xs text-red-500">Hint: {tableInfo.hint}</div>}
                                </div>
                              ))}
                            </div>
                          </CardContent>
                        </Card>
                      )}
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
                Product Inventory Deep Debug Analysis
              </CardTitle>
              <CardDescription>
                Comprehensive debugging of product inventory system with detailed diagnostics
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {!inventoryTestPassed ? (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    Product inventory test failed. Review the detailed debugging information below.
                  </AlertDescription>
                </Alert>
              ) : (
                <Alert>
                  <CheckCircle className="h-4 w-4" />
                  <AlertDescription>Product inventory system is working correctly!</AlertDescription>
                </Alert>
              )}

              {inventoryTestDetails && (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {/* Basic Info */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Table Status</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2">
                        <div className="flex justify-between">
                          <span>Table Exists:</span>
                          <Badge variant={inventoryTestDetails.tableExists ? "default" : "destructive"}>
                            {inventoryTestDetails.tableExists ? "Yes" : "No"}
                          </Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Total Records:</span>
                          <Badge variant="outline">{inventoryTestDetails.totalRecords}</Badge>
                        </div>
                        <div className="flex justify-between">
                          <span>Sample Records:</span>
                          <Badge variant="outline">{inventoryTestDetails.sampleRecords?.length || 0}</Badge>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Join Tests */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Relationship Tests</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Products Join:</span>
                          <div className="flex items-center gap-2">
                            {inventoryTestDetails.joinTests?.productsJoin?.success ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-red-600" />
                            )}
                            <Badge variant="outline">
                              {inventoryTestDetails.joinTests?.productsJoin?.records || 0} records
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Locations Join:</span>
                          <div className="flex items-center gap-2">
                            {inventoryTestDetails.joinTests?.locationsJoin?.success ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-red-600" />
                            )}
                            <Badge variant="outline">
                              {inventoryTestDetails.joinTests?.locationsJoin?.records || 0} records
                            </Badge>
                          </div>
                        </div>
                        <div className="flex items-center justify-between">
                          <span className="text-sm">Full Join:</span>
                          <div className="flex items-center gap-2">
                            {inventoryTestDetails.joinTests?.fullJoin?.success ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : (
                              <AlertTriangle className="h-4 w-4 text-red-600" />
                            )}
                            <Badge variant="outline">
                              {inventoryTestDetails.joinTests?.fullJoin?.records || 0} records
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>

                  {/* Location Breakdown */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-lg">Location Breakdown</CardTitle>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-2 max-h-48 overflow-y-auto">
                        {inventoryTestDetails.locationBreakdown &&
                          Object.entries(inventoryTestDetails.locationBreakdown).map(
                            ([locationId, info]: [string, any]) => (
                              <div key={locationId} className="p-2 bg-muted rounded text-sm">
                                <div className="font-medium truncate">{info.name}</div>
                                <div className="text-xs text-muted-foreground">
                                  {info.productCount} products, {info.totalStock} total stock
                                </div>
                              </div>
                            ),
                          )}
                      </div>
                    </CardContent>
                  </Card>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="locations" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Location-Specific Inventory Analysis
              </CardTitle>
              <CardDescription>Detailed analysis of inventory by individual locations</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-4 items-end">
                <div className="flex-1">
                  <label className="text-sm font-medium">Select Location for Analysis:</label>
                  <Select value={selectedLocation} onValueChange={setSelectedLocation}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose a location..." />
                    </SelectTrigger>
                    <SelectContent>
                      {locations.map((location) => (
                        <SelectItem key={location.id} value={location.id}>
                          {location.name} - {location.city}, {location.state}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <Button onClick={testLocationInventory} disabled={!selectedLocation}>
                  Analyze Location Inventory
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="creation" className="space-y-6">
          {allTestsPassed ? (
            <div className="space-y-4">
              <div className="text-center">
                <h2 className="text-2xl font-bold">Create New Package</h2>
                <p className="text-muted-foreground">All database tests passed - package creation is now available</p>
              </div>
              <Card>
                <CardContent className="text-center py-12">
                  <Package className="h-12 w-12 mx-auto mb-4 text-green-600" />
                  <h3 className="text-lg font-medium mb-2">Package Creation Ready</h3>
                  <p className="text-muted-foreground mb-4">
                    All {tests.filter((t) => t.status === "success").length} database tests passed successfully
                  </p>
                  <div className="flex gap-4 justify-center">
                    <Button onClick={() => (window.location.href = "/packages")}>Go to Package Management</Button>
                    <Button variant="outline" onClick={() => (window.location.href = "/test-inventory")}>
                      Test Inventory System
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <Card>
              <CardContent className="text-center py-12">
                <Package className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-medium mb-2">Package Creation Unavailable</h3>
                <p className="text-muted-foreground mb-4">
                  {tests.filter((t) => t.status === "success").length}/{tests.length} tests passed. Please resolve the
                  failing tests before creating packages.
                </p>
                <Button variant="outline" onClick={runDatabaseTests} disabled={testing}>
                  <Loader2 className={`h-4 w-4 mr-2 ${testing ? "animate-spin" : ""}`} />
                  Retry Tests
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
