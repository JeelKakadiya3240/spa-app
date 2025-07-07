"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/hooks/use-toast"
import { MapPin, Users, Activity, DollarSign, TestTube, CheckCircle, XCircle, AlertCircle, Loader2 } from "lucide-react"
import {
  getAllLocations,
  getActiveLocations,
  getLocationById,
  getLocationStaff,
  getUnassignedUsers,
  getLocationTreatments,
  getAvailableTreatments,
  getAllLocationStats,
  getActiveLocationTreatments,
  calculateFinalPrice,
  calculateFinalDuration,
  addTreatmentToLocation,
  updateLocationTreatments,
  getLocationTreatmentPriceHistory,
  copyTreatmentsBetweenLocations,
  type Location,
  type LocationWithStats,
  type UserProfile,
  type Treatment,
} from "@/lib/locations"

interface TestResult {
  name: string
  status: "success" | "error" | "warning"
  message: string
  details?: any
}

export function LocationSystemTester() {
  const [testing, setTesting] = useState(false)
  const [results, setResults] = useState<TestResult[]>([])
  const [testData, setTestData] = useState<{
    locations: Location[]
    locationStats: LocationWithStats[]
    treatments: Treatment[]
    staff: UserProfile[]
  } | null>(null)

  const addResult = (result: TestResult) => {
    setResults((prev) => [...prev, result])
  }

  const runAllTests = async () => {
    setTesting(true)
    setResults([])
    setTestData(null)

    try {
      // Test 1: Get all locations
      addResult({ name: "Getting all locations", status: "success", message: "Starting test..." })
      const allLocationsResult = await getAllLocations()
      if (allLocationsResult.success && allLocationsResult.locations) {
        addResult({
          name: "Get All Locations",
          status: "success",
          message: `Found ${allLocationsResult.locations.length} locations`,
          details: allLocationsResult.locations.map((l) => ({ id: l.id, name: l.name, active: l.is_active })),
        })
      } else {
        addResult({
          name: "Get All Locations",
          status: "error",
          message: allLocationsResult.error || "Failed to get locations",
        })
        return
      }

      // Test 2: Get active locations only
      const activeLocationsResult = await getActiveLocations()
      if (activeLocationsResult.success && activeLocationsResult.locations) {
        addResult({
          name: "Get Active Locations",
          status: "success",
          message: `Found ${activeLocationsResult.locations.length} active locations`,
        })
      } else {
        addResult({
          name: "Get Active Locations",
          status: "error",
          message: activeLocationsResult.error || "Failed to get active locations",
        })
      }

      // Test 3: Get location stats
      try {
        const locationStats = await getAllLocationStats()
        addResult({
          name: "Get Location Stats",
          status: "success",
          message: `Generated stats for ${locationStats.length} locations`,
          details: locationStats.map((l) => ({
            name: l.name,
            staff: l.total_staff,
            treatments: l.total_treatments,
            active_treatments: l.active_treatments,
          })),
        })
        setTestData((prev) => ({ ...prev, locationStats }) as any)
      } catch (error) {
        addResult({
          name: "Get Location Stats",
          status: "error",
          message: error instanceof Error ? error.message : "Failed to get location stats",
        })
      }

      // Test 4: Test individual location functions
      const testLocation = allLocationsResult.locations[0]
      if (testLocation) {
        // Get location by ID
        const locationByIdResult = await getLocationById(testLocation.id)
        if (locationByIdResult.success && locationByIdResult.location) {
          addResult({
            name: "Get Location By ID",
            status: "success",
            message: `Successfully retrieved location: ${locationByIdResult.location.name}`,
          })
        } else {
          addResult({
            name: "Get Location By ID",
            status: "error",
            message: locationByIdResult.error || "Failed to get location by ID",
          })
        }

        // Get location staff
        try {
          const locationStaff = await getLocationStaff(testLocation.id)
          addResult({
            name: "Get Location Staff",
            status: "success",
            message: `Found ${locationStaff.length} staff members for ${testLocation.name}`,
            details: locationStaff.map((s) => ({ name: s.full_name, role: s.role, active: s.is_active })),
          })
        } catch (error) {
          addResult({
            name: "Get Location Staff",
            status: "error",
            message: error instanceof Error ? error.message : "Failed to get location staff",
          })
        }

        // Get location treatments
        try {
          const locationTreatments = await getLocationTreatments(testLocation.id)
          addResult({
            name: "Get Location Treatments",
            status: "success",
            message: `Found ${locationTreatments.length} treatments configured for ${testLocation.name}`,
            details: locationTreatments.map((lt) => ({
              treatment: lt.treatments?.name,
              active: lt.is_active,
              price: lt.price,
              adjustment: lt.price_adjustment,
              duration: lt.duration_minutes,
            })),
          })

          // Test 5: Test pricing calculations
          if (locationTreatments.length > 0) {
            const testTreatment = locationTreatments[0]
            if (testTreatment.treatments) {
              const finalPrice = calculateFinalPrice(testTreatment.treatments, testTreatment)
              const finalDuration = calculateFinalDuration(testTreatment.treatments, testTreatment)

              addResult({
                name: "Test Pricing Calculations",
                status: "success",
                message: `Calculated pricing for ${testTreatment.treatments.name}`,
                details: {
                  base_price: testTreatment.treatments.base_price,
                  price_adjustment: testTreatment.price_adjustment,
                  custom_price: testTreatment.price,
                  final_price: finalPrice,
                  base_duration: testTreatment.treatments.duration,
                  custom_duration: testTreatment.duration_minutes,
                  final_duration: finalDuration,
                },
              })
            }
          } else {
            addResult({
              name: "Test Pricing Calculations",
              status: "warning",
              message: "No treatments configured to test pricing calculations",
            })
          }
        } catch (error) {
          addResult({
            name: "Get Location Treatments",
            status: "error",
            message: error instanceof Error ? error.message : "Failed to get location treatments",
          })
        }

        // Get active location treatments
        try {
          const activeTreatments = await getActiveLocationTreatments(testLocation.id)
          addResult({
            name: "Get Active Location Treatments",
            status: "success",
            message: `Found ${activeTreatments.length} active treatments for ${testLocation.name}`,
          })
        } catch (error) {
          addResult({
            name: "Get Active Location Treatments",
            status: "error",
            message: error instanceof Error ? error.message : "Failed to get active location treatments",
          })
        }

        // Get available treatments
        try {
          const availableTreatments = await getAvailableTreatments(testLocation.id)
          addResult({
            name: "Get Available Treatments",
            status: "success",
            message: `Found ${availableTreatments.length} treatments available to add to ${testLocation.name}`,
          })
          setTestData((prev) => ({ ...prev, treatments: availableTreatments }) as any)

          // Test 6: Test adding a treatment (if available)
          if (availableTreatments.length > 0) {
            try {
              const testTreatmentToAdd = availableTreatments[0]
              const addResult = await addTreatmentToLocation(testLocation.id, testTreatmentToAdd.id, {
                is_active: false,
                price_adjustment: 10,
                price: null,
                duration_minutes: null,
              })

              if (addResult.success) {
                addResult({
                  name: "Add Treatment to Location",
                  status: "success",
                  message: `Successfully added ${testTreatmentToAdd.name} to ${testLocation.name}`,
                  details: { treatment_id: testTreatmentToAdd.id, location_id: testLocation.id },
                })

                // Test 7: Test updating the treatment we just added
                const updateResult = await updateLocationTreatments(testLocation.id, [
                  {
                    treatment_id: testTreatmentToAdd.id,
                    is_active: true,
                    price_adjustment: 15,
                    price: 125.0,
                    duration_minutes: 90,
                  },
                ])

                if (updateResult.success) {
                  addResult({
                    name: "Update Location Treatment",
                    status: "success",
                    message: "Successfully updated treatment configuration",
                    details: {
                      treatment_id: testTreatmentToAdd.id,
                      updates: {
                        is_active: true,
                        price_adjustment: 15,
                        price: 125.0,
                        duration_minutes: 90,
                      },
                    },
                  })
                } else {
                  addResult({
                    name: "Update Location Treatment",
                    status: "error",
                    message: `Failed to update treatment: ${updateResult.error}`,
                  })
                }
              } else {
                addResult({
                  name: "Add Treatment to Location",
                  status: "error",
                  message: `Failed to add treatment: ${addResult.error}`,
                })
              }
            } catch (error) {
              addResult({
                name: "Add Treatment to Location",
                status: "error",
                message: `Error adding treatment: ${error instanceof Error ? error.message : "Unknown error"}`,
              })
            }
          }
        } catch (error) {
          addResult({
            name: "Get Available Treatments",
            status: "error",
            message: error instanceof Error ? error.message : "Failed to get available treatments",
          })
        }

        // Test 8: Test price history
        try {
          const priceHistory = await getLocationTreatmentPriceHistory(testLocation.id)
          addResult({
            name: "Price History",
            status: "success",
            message: `Loaded ${priceHistory.length} price history records`,
            details: priceHistory.slice(0, 5).map((h) => ({
              change_type: h.change_type,
              changed_at: h.changed_at,
              reason: h.reason,
            })),
          })
        } catch (error) {
          addResult({
            name: "Price History",
            status: "error",
            message: `Failed to load price history: ${error instanceof Error ? error.message : "Unknown error"}`,
          })
        }

        // Test 9: Test copying between locations (if we have multiple locations)
        if (allLocationsResult.locations.length > 1) {
          try {
            const sourceLocation = allLocationsResult.locations[0]
            const targetLocation = allLocationsResult.locations[1]

            const copyResult = await copyTreatmentsBetweenLocations({
              from_location_id: sourceLocation.id,
              to_location_id: targetLocation.id,
              copy_settings: {
                copy_pricing: true,
                copy_duration: true,
                copy_status: false,
                overwrite_existing: false,
              },
            })

            if (copyResult.success) {
              addResult({
                name: "Copy Treatments Between Locations",
                status: "success",
                message: `Copied ${copyResult.copied_count || 0} treatments from ${sourceLocation.name} to ${targetLocation.name}`,
                details: {
                  from: sourceLocation.name,
                  to: targetLocation.name,
                  copied_count: copyResult.copied_count,
                },
              })
            } else {
              addResult({
                name: "Copy Treatments Between Locations",
                status: "error",
                message: `Failed to copy treatments: ${copyResult.error}`,
              })
            }
          } catch (error) {
            addResult({
              name: "Copy Treatments Between Locations",
              status: "error",
              message: `Error copying treatments: ${error instanceof Error ? error.message : "Unknown error"}`,
            })
          }
        } else {
          addResult({
            name: "Copy Treatments Between Locations",
            status: "warning",
            message: "Need at least 2 locations to test copying functionality",
          })
        }
      }

      // Test 10: Get unassigned users
      try {
        const unassignedUsers = await getUnassignedUsers()
        addResult({
          name: "Get Unassigned Users",
          status: "success",
          message: `Found ${unassignedUsers.length} unassigned users`,
          details: unassignedUsers.map((u) => ({ name: u.full_name, role: u.role, email: u.email })),
        })
        setTestData((prev) => ({ ...prev, staff: unassignedUsers }) as any)
      } catch (error) {
        addResult({
          name: "Get Unassigned Users",
          status: "error",
          message: error instanceof Error ? error.message : "Failed to get unassigned users",
        })
      }

      // Store final test data
      setTestData({
        locations: allLocationsResult.locations,
        locationStats: testData?.locationStats || [],
        treatments: testData?.treatments || [],
        staff: testData?.staff || [],
      })

      const successCount = results.filter((r) => r.status === "success").length
      const errorCount = results.filter((r) => r.status === "error").length
      const warningCount = results.filter((r) => r.status === "warning").length

      toast({
        title: "Location System Test Complete",
        description: `${successCount} passed, ${errorCount} failed, ${warningCount} warnings`,
        variant: errorCount > 0 ? "destructive" : "default",
      })
    } catch (error) {
      addResult({
        name: "System Test",
        status: "error",
        message: error instanceof Error ? error.message : "Unexpected error during testing",
      })
    } finally {
      setTesting(false)
    }
  }

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      default:
        return <TestTube className="h-4 w-4" />
    }
  }

  const getStatusColor = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return "border-green-200 bg-green-50"
      case "error":
        return "border-red-200 bg-red-50"
      case "warning":
        return "border-yellow-200 bg-yellow-50"
      default:
        return "border-gray-200"
    }
  }

  return (
    <Card className="w-full">
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <TestTube className="h-5 w-5" />
          Location System Tester
        </CardTitle>
        <CardDescription>
          Comprehensive testing of all location management functions including staff assignments, treatment
          configurations, and pricing calculations.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center gap-2">
          <Button onClick={runAllTests} disabled={testing} className="flex items-center gap-2">
            {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : <TestTube className="h-4 w-4" />}
            {testing ? "Running Tests..." : "Run All Location Tests"}
          </Button>
          {results.length > 0 && (
            <Badge variant="outline">
              {results.filter((r) => r.status === "success").length} passed,{" "}
              {results.filter((r) => r.status === "error").length} failed,{" "}
              {results.filter((r) => r.status === "warning").length} warnings
            </Badge>
          )}
        </div>

        {results.length > 0 && (
          <div className="space-y-4">
            <Separator />
            <div>
              <h3 className="text-lg font-semibold mb-3">Test Results</h3>
              <ScrollArea className="h-[400px] pr-4">
                <div className="space-y-3">
                  {results.map((result, index) => (
                    <Card key={index} className={getStatusColor(result.status)}>
                      <CardContent className="p-4">
                        <div className="flex items-start gap-3">
                          {getStatusIcon(result.status)}
                          <div className="flex-1">
                            <div className="flex items-center gap-2">
                              <p className="font-medium text-sm">{result.name}</p>
                              <Badge variant="outline" className="text-xs">
                                {result.status}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">{result.message}</p>
                            {result.details && (
                              <details className="mt-2">
                                <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                                  View Details
                                </summary>
                                <pre className="text-xs bg-muted p-2 rounded mt-1 overflow-auto">
                                  {JSON.stringify(result.details, null, 2)}
                                </pre>
                              </details>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </div>
        )}

        {testData && (
          <div className="space-y-4">
            <Separator />
            <div>
              <h3 className="text-lg font-semibold mb-3">Test Data Summary</h3>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <MapPin className="h-4 w-4 text-blue-500" />
                      <div>
                        <p className="text-sm font-medium">Locations</p>
                        <p className="text-2xl font-bold">{testData.locations?.length || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <Users className="h-4 w-4 text-green-500" />
                      <div>
                        <p className="text-sm font-medium">Unassigned Staff</p>
                        <p className="text-2xl font-bold">{testData.staff?.length || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <Activity className="h-4 w-4 text-purple-500" />
                      <div>
                        <p className="text-sm font-medium">Available Treatments</p>
                        <p className="text-2xl font-bold">{testData.treatments?.length || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <div className="flex items-center gap-2">
                      <DollarSign className="h-4 w-4 text-orange-500" />
                      <div>
                        <p className="text-sm font-medium">Location Stats</p>
                        <p className="text-2xl font-bold">{testData.locationStats?.length || 0}</p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
