"use client"

import { useState } from "react"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { RefreshCw, Database, TestTube, CheckCircle, AlertCircle } from "lucide-react"

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  treatment_id?: string
  is_active: boolean
  consent_required?: boolean
  consent_text?: string
  created_at: string
  updated_at: string
}

export default function TestAddonsPage() {
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [testResults, setTestResults] = useState<Array<{ test: string; status: "success" | "error"; message: string }>>(
    [],
  )

  const handleAddonsChange = (newAddons: TreatmentAddon[]) => {
    setAddons(newAddons)
  }

  const runDatabaseTest = async () => {
    setLoading(true)
    setError(null)
    const results: Array<{ test: string; status: "success" | "error"; message: string }> = []

    try {
      // Test 1: Fetch all addons
      try {
        const response = await fetch("/api/treatment-addons")
        if (response.ok) {
          const data = await response.json()
          results.push({
            test: "Fetch All Add-ons",
            status: "success",
            message: `Retrieved ${data.addons?.length || 0} add-ons`,
          })
          setAddons(data.addons || [])
        } else {
          throw new Error(`HTTP ${response.status}`)
        }
      } catch (err) {
        results.push({
          test: "Fetch All Add-ons",
          status: "error",
          message: `Failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        })
      }

      // Test 2: Create new addon
      try {
        const testAddon = {
          name: `Test Add-on ${Date.now()}`,
          description: "This is a test add-on created by the system test",
          base_price: 25.99,
          duration: 15,
          is_active: true,
          consent_required: false,
        }

        const response = await fetch("/api/treatment-addons", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(testAddon),
        })

        if (response.ok) {
          const data = await response.json()
          results.push({
            test: "Create Add-on",
            status: "success",
            message: `Created add-on: ${data.addon.name}`,
          })

          // Test 3: Update the created addon
          try {
            const updateResponse = await fetch(`/api/treatment-addons/${data.addon.id}`, {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                ...testAddon,
                name: `${testAddon.name} (Updated)`,
                base_price: 30.99,
              }),
            })

            if (updateResponse.ok) {
              results.push({
                test: "Update Add-on",
                status: "success",
                message: "Successfully updated add-on",
              })
            } else {
              throw new Error(`HTTP ${updateResponse.status}`)
            }
          } catch (err) {
            results.push({
              test: "Update Add-on",
              status: "error",
              message: `Failed: ${err instanceof Error ? err.message : "Unknown error"}`,
            })
          }

          // Test 4: Toggle status
          try {
            const toggleResponse = await fetch(`/api/treatment-addons/${data.addon.id}`, {
              method: "PATCH",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ action: "toggle_status" }),
            })

            if (toggleResponse.ok) {
              results.push({
                test: "Toggle Status",
                status: "success",
                message: "Successfully toggled add-on status",
              })
            } else {
              throw new Error(`HTTP ${toggleResponse.status}`)
            }
          } catch (err) {
            results.push({
              test: "Toggle Status",
              status: "error",
              message: `Failed: ${err instanceof Error ? err.message : "Unknown error"}`,
            })
          }

          // Test 5: Soft delete
          try {
            const deleteResponse = await fetch(`/api/treatment-addons/${data.addon.id}`, {
              method: "DELETE",
            })

            if (deleteResponse.ok) {
              results.push({
                test: "Soft Delete",
                status: "success",
                message: "Successfully soft deleted add-on",
              })
            } else {
              throw new Error(`HTTP ${deleteResponse.status}`)
            }
          } catch (err) {
            results.push({
              test: "Soft Delete",
              status: "error",
              message: `Failed: ${err instanceof Error ? err.message : "Unknown error"}`,
            })
          }
        } else {
          throw new Error(`HTTP ${response.status}`)
        }
      } catch (err) {
        results.push({
          test: "Create Add-on",
          status: "error",
          message: `Failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        })
      }

      // Test 6: Search functionality
      try {
        const searchResponse = await fetch("/api/treatment-addons?search=aromatherapy")
        if (searchResponse.ok) {
          const data = await searchResponse.json()
          results.push({
            test: "Search Add-ons",
            status: "success",
            message: `Found ${data.addons?.length || 0} add-ons matching 'aromatherapy'`,
          })
        } else {
          throw new Error(`HTTP ${searchResponse.status}`)
        }
      } catch (err) {
        results.push({
          test: "Search Add-ons",
          status: "error",
          message: `Failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        })
      }

      // Test 7: Filter by active status
      try {
        const activeResponse = await fetch("/api/treatment-addons?active=true")
        if (activeResponse.ok) {
          const data = await activeResponse.json()
          results.push({
            test: "Filter Active Add-ons",
            status: "success",
            message: `Found ${data.addons?.length || 0} active add-ons`,
          })
        } else {
          throw new Error(`HTTP ${activeResponse.status}`)
        }
      } catch (err) {
        results.push({
          test: "Filter Active Add-ons",
          status: "error",
          message: `Failed: ${err instanceof Error ? err.message : "Unknown error"}`,
        })
      }

      setTestResults(results)
    } catch (error) {
      setError(error instanceof Error ? error.message : "Unknown error occurred")
    } finally {
      setLoading(false)
    }
  }

  const successfulTests = testResults.filter((r) => r.status === "success").length
  const totalTests = testResults.length

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Treatment Add-ons Test Page</h1>
          <p className="text-muted-foreground">Test and manage treatment add-ons functionality</p>
        </div>
        <Button onClick={runDatabaseTest} disabled={loading}>
          {loading ? (
            <>
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
              Testing...
            </>
          ) : (
            <>
              <TestTube className="h-4 w-4 mr-2" />
              Run Tests
            </>
          )}
        </Button>
      </div>

      {error && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="manager" className="space-y-4">
        <TabsList>
          <TabsTrigger value="manager">Add-on Manager</TabsTrigger>
          <TabsTrigger value="tests">Test Results</TabsTrigger>
          <TabsTrigger value="api">API Documentation</TabsTrigger>
        </TabsList>

        <TabsContent value="manager">
          <TreatmentAddonManager addons={addons} onAddonsChange={handleAddonsChange} />
        </TabsContent>

        <TabsContent value="tests">
          <Card>
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>System Tests</CardTitle>
                  <CardDescription>Automated tests for treatment add-ons functionality</CardDescription>
                </div>
                {totalTests > 0 && (
                  <Badge variant={successfulTests === totalTests ? "default" : "destructive"}>
                    {successfulTests}/{totalTests} Passed
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {testResults.length === 0 ? (
                <div className="text-center py-8">
                  <Database className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No tests run yet</h3>
                  <p className="text-muted-foreground mb-4">Click "Run Tests" to test the add-ons system</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {testResults.map((result, index) => (
                    <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {result.status === "success" ? (
                          <CheckCircle className="h-5 w-5 text-green-600" />
                        ) : (
                          <AlertCircle className="h-5 w-5 text-red-600" />
                        )}
                        <div>
                          <div className="font-medium">{result.test}</div>
                          <div className="text-sm text-muted-foreground">{result.message}</div>
                        </div>
                      </div>
                      <Badge variant={result.status === "success" ? "default" : "destructive"}>
                        {result.status === "success" ? "PASS" : "FAIL"}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="api">
          <Card>
            <CardHeader>
              <CardTitle>API Endpoints</CardTitle>
              <CardDescription>Available endpoints for treatment add-ons management</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">GET</Badge>
                    <code className="text-sm">/api/treatment-addons</code>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">Fetch all treatment add-ons</p>
                  <div className="text-xs text-muted-foreground">
                    Query params: <code>active</code>, <code>search</code>, <code>treatment_id</code>
                  </div>
                </div>

                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">POST</Badge>
                    <code className="text-sm">/api/treatment-addons</code>
                  </div>
                  <p className="text-sm text-muted-foreground">Create a new treatment add-on</p>
                </div>

                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">GET</Badge>
                    <code className="text-sm">/api/treatment-addons/[id]</code>
                  </div>
                  <p className="text-sm text-muted-foreground">Fetch a specific treatment add-on</p>
                </div>

                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">PUT</Badge>
                    <code className="text-sm">/api/treatment-addons/[id]</code>
                  </div>
                  <p className="text-sm text-muted-foreground">Update a treatment add-on</p>
                </div>

                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">PATCH</Badge>
                    <code className="text-sm">/api/treatment-addons/[id]</code>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">Partial update or action on add-on</p>
                  <div className="text-xs text-muted-foreground">
                    Actions: <code>toggle_status</code>, <code>activate</code>, <code>deactivate</code>
                  </div>
                </div>

                <div className="border rounded-lg p-4">
                  <div className="flex items-center gap-2 mb-2">
                    <Badge variant="outline">DELETE</Badge>
                    <code className="text-sm">/api/treatment-addons/[id]</code>
                  </div>
                  <p className="text-sm text-muted-foreground mb-2">
                    Delete a treatment add-on (soft delete by default)
                  </p>
                  <div className="text-xs text-muted-foreground">
                    Query param: <code>hard=true</code> for permanent deletion
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
