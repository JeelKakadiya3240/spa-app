"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { TreatmentAddonManager } from "@/components/treatment-addon-manager"
import { CheckCircle, XCircle, Loader2, TestTube, Database, Zap, Search, Filter, Plus, Edit, Trash2 } from 'lucide-react'

interface TestResult {
  name: string
  status: "pending" | "success" | "error"
  message: string
  duration?: number
}

interface TreatmentAddon {
  id: string
  name: string
  description: string
  base_price: number
  duration: number
  is_active: boolean
  consent_required?: boolean
  consent_text?: string
  created_at: string
  updated_at: string
}

export default function TestAddonsPage() {
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [createdAddonId, setCreatedAddonId] = useState<string | null>(null)

  const updateTestResult = (name: string, status: TestResult["status"], message: string, duration?: number) => {
    setTestResults(prev => prev.map(test => 
      test.name === name ? { ...test, status, message, duration } : test
    ))
  }

  const runTests = async () => {
    setIsRunning(true)
    setCreatedAddonId(null)
    
    const tests: TestResult[] = [
      { name: "Fetch All Add-ons", status: "pending", message: "Starting..." },
      { name: "Create Add-on", status: "pending", message: "Starting..." },
      { name: "Update Add-on", status: "pending", message: "Starting..." },
      { name: "Toggle Status", status: "pending", message: "Starting..." },
      { name: "Soft Delete", status: "pending", message: "Starting..." },
      { name: "Search Functionality", status: "pending", message: "Starting..." },
      { name: "Filter by Status", status: "pending", message: "Starting..." },
    ]
    
    setTestResults(tests)

    try {
      // Test 1: Fetch All Add-ons
      const startTime1 = Date.now()
      const response1 = await fetch("/api/treatment-addons")
      const duration1 = Date.now() - startTime1
      
      if (response1.ok) {
        const data = await response1.json()
        setAddons(data)
        updateTestResult("Fetch All Add-ons", "success", `Fetched ${data.length} add-ons`, duration1)
      } else {
        updateTestResult("Fetch All Add-ons", "error", `HTTP ${response1.status}: ${response1.statusText}`, duration1)
        return
      }

      // Test 2: Create Add-on
      const startTime2 = Date.now()
      const newAddon = {
        name: "Test Enhancement",
        description: "A test add-on for automated testing",
        base_price: 35.00,
        duration: 10,
        consent_required: true,
        consent_text: "This is a test add-on. Please confirm you understand this is for testing purposes.",
        is_active: true
      }

      const response2 = await fetch("/api/treatment-addons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newAddon)
      })
      const duration2 = Date.now() - startTime2

      if (response2.ok) {
        const created = await response2.json()
        setCreatedAddonId(created.id)
        updateTestResult("Create Add-on", "success", `Created add-on: ${created.name}`, duration2)
      } else {
        const error = await response2.json()
        updateTestResult("Create Add-on", "error", error.error || "Failed to create", duration2)
        return
      }

      // Test 3: Update Add-on
      if (createdAddonId || addons.length > 0) {
        const startTime3 = Date.now()
        const targetId = createdAddonId || addons[0].id
        const updateData = {
          name: "Updated Test Enhancement",
          description: "Updated description for testing",
          base_price: 40.00,
          duration: 15,
          consent_required: false,
          consent_text: "",
          is_active: true
        }

        const response3 = await fetch(`/api/treatment-addons/${targetId}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(updateData)
        })
        const duration3 = Date.now() - startTime3

        if (response3.ok) {
          updateTestResult("Update Add-on", "success", "Successfully updated add-on", duration3)
        } else {
          const error = await response3.json()
          updateTestResult("Update Add-on", "error", error.error || "Failed to update", duration3)
        }
      }

      // Test 4: Toggle Status
      if (createdAddonId || addons.length > 0) {
        const startTime4 = Date.now()
        const targetId = createdAddonId || addons[0].id

        const response4 = await fetch(`/api/treatment-addons/${targetId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "toggle_status" })
        })
        const duration4 = Date.now() - startTime4

        if (response4.ok) {
          updateTestResult("Toggle Status", "success", "Successfully toggled status", duration4)
        } else {
          const error = await response4.json()
          updateTestResult("Toggle Status", "error", error.error || "Failed to toggle", duration4)
        }
      }

      // Test 5: Soft Delete
      if (createdAddonId) {
        const startTime5 = Date.now()
        const response5 = await fetch(`/api/treatment-addons/${createdAddonId}`, {
          method: "DELETE"
        })
        const duration5 = Date.now() - startTime5

        if (response5.ok) {
          updateTestResult("Soft Delete", "success", "Successfully soft deleted add-on", duration5)
        } else {
          const error = await response5.json()
          updateTestResult("Soft Delete", "error", error.error || "Failed to delete", duration5)
        }
      }

      // Test 6: Search Functionality
      const startTime6 = Date.now()
      const response6 = await fetch("/api/treatment-addons?search=aromatherapy")
      const duration6 = Date.now() - startTime6

      if (response6.ok) {
        const searchResults = await response6.json()
        updateTestResult("Search Functionality", "success", `Found ${searchResults.length} results for 'aromatherapy'`, duration6)
      } else {
        updateTestResult("Search Functionality", "error", "Search failed", duration6)
      }

      // Test 7: Filter by Status
      const startTime7 = Date.now()
      const response7 = await fetch("/api/treatment-addons?status=active")
      const duration7 = Date.now() - startTime7

      if (response7.ok) {
        const activeResults = await response7.json()
        updateTestResult("Filter by Status", "success", `Found ${activeResults.length} active add-ons`, duration7)
      } else {
        updateTestResult("Filter by Status", "error", "Filter failed", duration7)
      }

    } catch (error) {
      console.error("Test suite error:", error)
      setTestResults(prev => prev.map(test => 
        test.status === "pending" ? { ...test, status: "error", message: "Test suite failed" } : test
      ))
    } finally {
      setIsRunning(false)
    }
  }

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case "error":
        return <XCircle className="h-4 w-4 text-red-600" />
      case "pending":
        return <Loader2 className="h-4 w-4 text-blue-600 animate-spin" />
    }
  }

  const getStatusColor = (status: TestResult["status"]) => {
    switch (status) {
      case "success":
        return "border-green-200 bg-green-50"
      case "error":
        return "border-red-200 bg-red-50"
      case "pending":
        return "border-blue-200 bg-blue-50"
    }
  }

  const successCount = testResults.filter(t => t.status === "success").length
  const errorCount = testResults.filter(t => t.status === "error").length
  const pendingCount = testResults.filter(t => t.status === "pending").length

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold">Treatment Add-ons Test Suite</h1>
          <p className="text-muted-foreground">
            Comprehensive testing of the treatment add-ons CRUD system
          </p>
        </div>
        <Button onClick={runTests} disabled={isRunning}>
          {isRunning ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Running Tests...
            </>
          ) : (
            <>
              <TestTube className="h-4 w-4 mr-2" />
              Run Test Suite
            </>
          )}
        </Button>
      </div>

      {/* Test Results Summary */}
      {testResults.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Total Tests</p>
                  <p className="text-2xl font-bold">{testResults.length}</p>
                </div>
                <TestTube className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Passed</p>
                  <p className="text-2xl font-bold text-green-600">{successCount}</p>
                </div>
                <CheckCircle className="h-8 w-8 text-green-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Failed</p>
                  <p className="text-2xl font-bold text-red-600">{errorCount}</p>
                </div>
                <XCircle className="h-8 w-8 text-red-600" />
              </div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-muted-foreground">Running</p>
                  <p className="text-2xl font-bold text-blue-600">{pendingCount}</p>
                </div>
                <Loader2 className="h-8 w-8 text-blue-600" />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Test Results */}
      {testResults.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              API Test Results
            </CardTitle>
            <CardDescription>
              Automated testing of all CRUD operations and functionality
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {testResults.map((test, index) => (
                <div
                  key={index}
                  className={`p-4 rounded-lg border ${getStatusColor(test.status)}`}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(test.status)}
                      <div>
                        <h4 className="font-medium">{test.name}</h4>
                        <p className="text-sm text-muted-foreground">{test.message}</p>
                      </div>
                    </div>
                    {test.duration && (
                      <Badge variant="outline" className="text-xs">
                        {test.duration}ms
                      </Badge>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* API Documentation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Zap className="h-5 w-5" />
            API Endpoints
          </CardTitle>
          <CardDescription>
            Available endpoints for treatment add-ons management
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  GET /api/treatment-addons
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Fetch all add-ons with optional search and status filtering
                </p>
              </div>
              <div className="space-y-2">
                <Badge variant="outline" className="bg-blue-50 text-blue-700 border-blue-200">
                  POST /api/treatment-addons
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Create a new treatment add-on
                </p>
              </div>
              <div className="space-y-2">
                <Badge variant="outline" className="bg-yellow-50 text-yellow-700 border-yellow-200">
                  PUT /api/treatment-addons/[id]
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Update an existing add-on completely
                </p>
              </div>
              <div className="space-y-2">
                <Badge variant="outline" className="bg-purple-50 text-purple-700 border-purple-200">
                  PATCH /api/treatment-addons/[id]
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Partial updates and status actions
                </p>
              </div>
              <div className="space-y-2">
                <Badge variant="outline" className="bg-red-50 text-red-700 border-red-200">
                  DELETE /api/treatment-addons/[id]
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Soft delete (default) or hard delete with ?hard=true
                </p>
              </div>
              <div className="space-y-2">
                <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
                  GET /api/treatment-addons/[id]
                </Badge>
                <p className="text-sm text-muted-foreground">
                  Fetch a specific add-on by ID
                </p>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>

      <Separator />

      {/* Interactive Add-on Manager */}
      <div>
        <div className="mb-4">
          <h2 className="text-2xl font-bold">Interactive Add-on Manager</h2>
          <p className="text-muted-foreground">
            Test the full add-on management interface with real data
          </p>
        </div>
        <TreatmentAddonManager addons={addons} onAddonsChange={setAddons} />
      </div>
    </div>
  )
}
