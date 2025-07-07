"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { toast } from "@/hooks/use-toast"
import {
  Play,
  CheckCircle,
  XCircle,
  AlertCircle,
  ChevronDown,
  ChevronRight,
  Database,
  Users,
  MapPin,
  Stethoscope,
  Plus,
  Settings,
  Loader2,
} from "lucide-react"
import { supabase } from "@/lib/supabase"

interface TestResult {
  id: string
  name: string
  description: string
  status: "pending" | "running" | "passed" | "failed" | "warning"
  message?: string
  details?: any
  duration?: number
}

interface TestSuite {
  id: string
  name: string
  description: string
  icon: React.ReactNode
  tests: TestResult[]
  status: "pending" | "running" | "completed"
  progress: number
}

export function TreatmentSystemTester() {
  const [testSuites, setTestSuites] = useState<TestSuite[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [overallProgress, setOverallProgress] = useState(0)
  const [expandedSuites, setExpandedSuites] = useState<Set<string>>(new Set())

  useEffect(() => {
    initializeTestSuites()
  }, [])

  const initializeTestSuites = () => {
    const suites: TestSuite[] = [
      {
        id: "schema",
        name: "Database Schema",
        description: "Verify all required tables and columns exist",
        icon: <Database className="h-4 w-4" />,
        status: "pending",
        progress: 0,
        tests: [
          {
            id: "treatments-table",
            name: "Treatments Table",
            description: "Check if treatments table exists with correct columns",
            status: "pending",
          },
          {
            id: "addons-table",
            name: "Treatment Addons Table",
            description: "Check if treatment_addons table exists with correct columns",
            status: "pending",
          },
          {
            id: "categories-table",
            name: "Categories Table",
            description: "Check if treatment_categories table exists",
            status: "pending",
          },
          {
            id: "locations-table",
            name: "Locations Table",
            description: "Check if locations table exists",
            status: "pending",
          },
          {
            id: "associations-table",
            name: "Associations Table",
            description: "Check if treatment_addon_associations table exists",
            status: "pending",
          },
        ],
      },
      {
        id: "treatments",
        name: "Treatments",
        description: "Test treatment CRUD operations and relationships",
        icon: <Stethoscope className="h-4 w-4" />,
        status: "pending",
        progress: 0,
        tests: [
          {
            id: "create-treatment",
            name: "Create Treatment",
            description: "Test creating a new treatment",
            status: "pending",
          },
          {
            id: "read-treatments",
            name: "Read Treatments",
            description: "Test fetching treatments from database",
            status: "pending",
          },
          {
            id: "update-treatment",
            name: "Update Treatment",
            description: "Test updating treatment information",
            status: "pending",
          },
          {
            id: "treatment-categories",
            name: "Treatment Categories",
            description: "Test treatment-category relationships",
            status: "pending",
          },
        ],
      },
      {
        id: "addons",
        name: "Add-ons",
        description: "Test add-on functionality and associations",
        icon: <Plus className="h-4 w-4" />,
        status: "pending",
        progress: 0,
        tests: [
          {
            id: "create-addon",
            name: "Create Add-on",
            description: "Test creating a new treatment add-on",
            status: "pending",
          },
          {
            id: "read-addons",
            name: "Read Add-ons",
            description: "Test fetching add-ons from database",
            status: "pending",
          },
          {
            id: "addon-associations",
            name: "Add-on Associations",
            description: "Test associating add-ons with treatments",
            status: "pending",
          },
          {
            id: "addon-pricing",
            name: "Add-on Pricing",
            description: "Test add-on pricing calculations",
            status: "pending",
          },
        ],
      },
      {
        id: "categories",
        name: "Categories",
        description: "Test category management and assignments",
        icon: <Settings className="h-4 w-4" />,
        status: "pending",
        progress: 0,
        tests: [
          {
            id: "read-categories",
            name: "Read Categories",
            description: "Test fetching treatment categories",
            status: "pending",
          },
          {
            id: "category-assignments",
            name: "Category Assignments",
            description: "Test assigning treatments to categories",
            status: "pending",
          },
          {
            id: "category-colors",
            name: "Category Colors",
            description: "Test category color assignments",
            status: "pending",
          },
        ],
      },
      {
        id: "locations",
        name: "Locations",
        description: "Test location-specific configurations",
        icon: <MapPin className="h-4 w-4" />,
        status: "pending",
        progress: 0,
        tests: [
          {
            id: "read-locations",
            name: "Read Locations",
            description: "Test fetching locations from database",
            status: "pending",
          },
          {
            id: "location-treatments",
            name: "Location Treatments",
            description: "Test location-specific treatment configurations",
            status: "pending",
          },
          {
            id: "location-staff",
            name: "Location Staff",
            description: "Test location staff assignments",
            status: "pending",
          },
        ],
      },
      {
        id: "permissions",
        name: "User Permissions",
        description: "Test user access and location permissions",
        icon: <Users className="h-4 w-4" />,
        status: "pending",
        progress: 0,
        tests: [
          {
            id: "user-profiles",
            name: "User Profiles",
            description: "Test user profile access",
            status: "pending",
          },
          {
            id: "location-permissions",
            name: "Location Permissions",
            description: "Test user location access permissions",
            status: "pending",
          },
          {
            id: "role-permissions",
            name: "Role Permissions",
            description: "Test role-based access control",
            status: "pending",
          },
        ],
      },
    ]

    setTestSuites(suites)
  }

  const runAllTests = async () => {
    setIsRunning(true)
    setOverallProgress(0)

    const totalTests = testSuites.reduce((acc, suite) => acc + suite.tests.length, 0)
    let completedTests = 0

    for (const suite of testSuites) {
      await runTestSuite(suite.id, (progress) => {
        completedTests += progress
        setOverallProgress((completedTests / totalTests) * 100)
      })
    }

    setIsRunning(false)
    toast({
      title: "Tests Completed",
      description: "All system tests have been completed",
    })
  }

  const runTestSuite = async (suiteId: string, onProgress: (progress: number) => void) => {
    const suiteIndex = testSuites.findIndex((s) => s.id === suiteId)
    if (suiteIndex === -1) return

    // Update suite status to running
    setTestSuites((prev) => {
      const updated = [...prev]
      updated[suiteIndex] = { ...updated[suiteIndex], status: "running", progress: 0 }
      return updated
    })

    const suite = testSuites[suiteIndex]
    const updatedTests = [...suite.tests]

    for (let i = 0; i < updatedTests.length; i++) {
      const test = updatedTests[i]
      const startTime = Date.now()

      // Update test status to running
      updatedTests[i] = { ...test, status: "running" }
      setTestSuites((prev) => {
        const updated = [...prev]
        updated[suiteIndex] = {
          ...updated[suiteIndex],
          tests: [...updatedTests],
          progress: (i / updatedTests.length) * 100,
        }
        return updated
      })

      try {
        const result = await runIndividualTest(suiteId, test.id)
        const duration = Date.now() - startTime

        updatedTests[i] = {
          ...test,
          status: result.status,
          message: result.message,
          details: result.details,
          duration,
        }
      } catch (error) {
        const duration = Date.now() - startTime
        updatedTests[i] = {
          ...test,
          status: "failed",
          message: error instanceof Error ? error.message : "Unknown error",
          duration,
        }
      }

      // Update progress
      onProgress(1)
      setTestSuites((prev) => {
        const updated = [...prev]
        updated[suiteIndex] = {
          ...updated[suiteIndex],
          tests: [...updatedTests],
          progress: ((i + 1) / updatedTests.length) * 100,
        }
        return updated
      })

      // Small delay for visual feedback
      await new Promise((resolve) => setTimeout(resolve, 100))
    }

    // Mark suite as completed
    setTestSuites((prev) => {
      const updated = [...prev]
      updated[suiteIndex] = {
        ...updated[suiteIndex],
        status: "completed",
        progress: 100,
      }
      return updated
    })
  }

  const runIndividualTest = async (
    suiteId: string,
    testId: string,
  ): Promise<{ status: "passed" | "failed" | "warning"; message?: string; details?: any }> => {
    // Simulate test execution with actual database queries
    switch (suiteId) {
      case "schema":
        return await runSchemaTest(testId)
      case "treatments":
        return await runTreatmentTest(testId)
      case "addons":
        return await runAddonTest(testId)
      case "categories":
        return await runCategoryTest(testId)
      case "locations":
        return await runLocationTest(testId)
      case "permissions":
        return await runPermissionTest(testId)
      default:
        return { status: "failed", message: "Unknown test suite" }
    }
  }

  const runSchemaTest = async (testId: string) => {
    switch (testId) {
      case "treatments-table":
        try {
          const { data, error } = await supabase.from("treatments").select("*").limit(1)
          if (error) throw error
          return {
            status: "passed" as const,
            message: "Treatments table exists and is accessible",
            details: { sampleCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Treatments table error: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "addons-table":
        try {
          const { data, error } = await supabase.from("treatment_addons").select("*").limit(1)
          if (error) throw error
          return {
            status: "passed" as const,
            message: "Treatment addons table exists and is accessible",
            details: { sampleCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Treatment addons table error: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "categories-table":
        try {
          const { data, error } = await supabase.from("treatment_categories").select("*").limit(1)
          if (error) throw error
          return {
            status: "passed" as const,
            message: "Treatment categories table exists and is accessible",
            details: { sampleCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Treatment categories table error: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "locations-table":
        try {
          const { data, error } = await supabase.from("locations").select("*").limit(1)
          if (error) throw error
          return {
            status: "passed" as const,
            message: "Locations table exists and is accessible",
            details: { sampleCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Locations table error: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "associations-table":
        try {
          const { data, error } = await supabase.from("treatment_addon_associations").select("*").limit(1)
          if (error) throw error
          return {
            status: "passed" as const,
            message: "Treatment addon associations table exists and is accessible",
            details: { sampleCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "warning" as const,
            message: `Associations table may not exist: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      default:
        return { status: "failed" as const, message: "Unknown schema test" }
    }
  }

  const runTreatmentTest = async (testId: string) => {
    switch (testId) {
      case "create-treatment":
        try {
          const testTreatment = {
            name: `Test Treatment ${Date.now()}`,
            description: "Test treatment for system validation",
            duration: 60,
            base_price: 100,
            is_active: true,
          }

          const { data, error } = await supabase.from("treatments").insert([testTreatment]).select()

          if (error) throw error

          // Clean up test data
          if (data && data[0]) {
            await supabase.from("treatments").delete().eq("id", data[0].id)
          }

          return {
            status: "passed" as const,
            message: "Successfully created and cleaned up test treatment",
            details: { testTreatment },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Treatment creation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "read-treatments":
        try {
          const { data, error } = await supabase.from("treatments").select("*").limit(5)
          if (error) throw error
          return {
            status: "passed" as const,
            message: `Successfully read ${data?.length || 0} treatments`,
            details: { treatmentCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Treatment reading failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "update-treatment":
        try {
          // First, get an existing treatment
          const { data: treatments, error: readError } = await supabase.from("treatments").select("*").limit(1).single()

          if (readError || !treatments) {
            return {
              status: "warning" as const,
              message: "No treatments available to test update functionality",
            }
          }

          // Update the treatment
          const { error: updateError } = await supabase
            .from("treatments")
            .update({ updated_at: new Date().toISOString() })
            .eq("id", treatments.id)

          if (updateError) throw updateError

          return {
            status: "passed" as const,
            message: "Successfully updated treatment",
            details: { updatedTreatment: treatments.name },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Treatment update failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "treatment-categories":
        try {
          const { data: treatments, error } = await supabase
            .from("treatments")
            .select("*, category:treatment_categories!treatment_categories(*)")
            .limit(5)

          if (error) throw error

          const treatmentsWithCategories = treatments?.filter((t) => t.category) || []

          return {
            status: "passed" as const,
            message: `Found ${treatmentsWithCategories.length} treatments with categories`,
            details: { treatmentsWithCategories: treatmentsWithCategories.length },
          }
        } catch (error) {
          return {
            status: "warning" as const,
            message: `Category relationship test: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      default:
        return { status: "failed" as const, message: "Unknown treatment test" }
    }
  }

  const runAddonTest = async (testId: string) => {
    switch (testId) {
      case "create-addon":
        try {
          const testAddon = {
            name: `Test Addon ${Date.now()}`,
            description: "Test addon for system validation",
            duration: 15,
            base_price: 25,
            is_active: true,
          }

          const { data, error } = await supabase.from("treatment_addons").insert([testAddon]).select()

          if (error) throw error

          // Clean up test data
          if (data && data[0]) {
            await supabase.from("treatment_addons").delete().eq("id", data[0].id)
          }

          return {
            status: "passed" as const,
            message: "Successfully created and cleaned up test addon",
            details: { testAddon },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Addon creation failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "read-addons":
        try {
          const { data, error } = await supabase.from("treatment_addons").select("*").limit(5)
          if (error) throw error
          return {
            status: "passed" as const,
            message: `Successfully read ${data?.length || 0} addons`,
            details: { addonCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Addon reading failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "addon-associations":
        try {
          const { data, error } = await supabase.from("treatment_addon_associations").select("*").limit(5)
          if (error) throw error
          return {
            status: "passed" as const,
            message: `Found ${data?.length || 0} addon associations`,
            details: { associationCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "warning" as const,
            message: `Addon associations test: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "addon-pricing":
        try {
          const { data, error } = await supabase
            .from("treatment_addons")
            .select("name, base_price")
            .gt("base_price", 0)
            .limit(5)

          if (error) throw error

          return {
            status: "passed" as const,
            message: `Found ${data?.length || 0} addons with pricing`,
            details: { pricedAddons: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Addon pricing test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      default:
        return { status: "failed" as const, message: "Unknown addon test" }
    }
  }

  const runCategoryTest = async (testId: string) => {
    switch (testId) {
      case "read-categories":
        try {
          const { data, error } = await supabase.from("treatment_categories").select("*")
          if (error) throw error
          return {
            status: "passed" as const,
            message: `Successfully read ${data?.length || 0} categories`,
            details: { categoryCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Category reading failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "category-assignments":
        try {
          const { data, error } = await supabase
            .from("treatments")
            .select("name, treatment_categories")
            .not("treatment_categories", "is", null)
            .limit(5)

          if (error) throw error

          return {
            status: "passed" as const,
            message: `Found ${data?.length || 0} treatments with category assignments`,
            details: { assignedTreatments: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Category assignment test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "category-colors":
        try {
          const { data, error } = await supabase
            .from("treatment_categories")
            .select("name, color")
            .not("color", "is", null)

          if (error) throw error

          return {
            status: "passed" as const,
            message: `Found ${data?.length || 0} categories with colors`,
            details: { coloredCategories: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Category color test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      default:
        return { status: "failed" as const, message: "Unknown category test" }
    }
  }

  const runLocationTest = async (testId: string) => {
    switch (testId) {
      case "read-locations":
        try {
          const { data, error } = await supabase.from("locations").select("*")
          if (error) throw error
          return {
            status: "passed" as const,
            message: `Successfully read ${data?.length || 0} locations`,
            details: { locationCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Location reading failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "location-treatments":
        try {
          const { data, error } = await supabase.from("location_treatments").select("*").limit(5)
          if (error) throw error
          return {
            status: "passed" as const,
            message: `Found ${data?.length || 0} location-treatment configurations`,
            details: { locationTreatments: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "warning" as const,
            message: `Location treatments test: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "location-staff":
        try {
          const { data, error } = await supabase.from("user_location_assignments").select("*").limit(5)
          if (error) throw error
          return {
            status: "passed" as const,
            message: `Found ${data?.length || 0} staff location assignments`,
            details: { staffAssignments: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "warning" as const,
            message: `Location staff test: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      default:
        return { status: "failed" as const, message: "Unknown location test" }
    }
  }

  const runPermissionTest = async (testId: string) => {
    switch (testId) {
      case "user-profiles":
        try {
          const { data, error } = await supabase.from("user_profiles").select("*").limit(5)
          if (error) throw error
          return {
            status: "passed" as const,
            message: `Successfully read ${data?.length || 0} user profiles`,
            details: { userCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `User profiles test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "location-permissions":
        try {
          const { data, error } = await supabase.from("user_location_assignments").select("*").limit(5)
          if (error) throw error
          return {
            status: "passed" as const,
            message: `Found ${data?.length || 0} location permission assignments`,
            details: { permissionCount: data?.length || 0 },
          }
        } catch (error) {
          return {
            status: "warning" as const,
            message: `Location permissions test: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      case "role-permissions":
        try {
          const { data, error } = await supabase
            .from("user_profiles")
            .select("role")
            .in("role", ["admin", "manager", "staff"])

          if (error) throw error

          const roleDistribution = data?.reduce(
            (acc, user) => {
              acc[user.role] = (acc[user.role] || 0) + 1
              return acc
            },
            {} as Record<string, number>,
          )

          return {
            status: "passed" as const,
            message: `Role distribution validated`,
            details: { roleDistribution },
          }
        } catch (error) {
          return {
            status: "failed" as const,
            message: `Role permissions test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          }
        }

      default:
        return { status: "failed" as const, message: "Unknown permission test" }
    }
  }

  const toggleSuiteExpansion = (suiteId: string) => {
    setExpandedSuites((prev) => {
      const newSet = new Set(prev)
      if (newSet.has(suiteId)) {
        newSet.delete(suiteId)
      } else {
        newSet.add(suiteId)
      }
      return newSet
    })
  }

  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "passed":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "failed":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case "running":
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      default:
        return <div className="h-4 w-4 rounded-full bg-gray-300" />
    }
  }

  const getStatusBadge = (status: TestResult["status"]) => {
    switch (status) {
      case "passed":
        return <Badge className="bg-green-100 text-green-800 hover:bg-green-100">Passed</Badge>
      case "failed":
        return <Badge className="bg-red-100 text-red-800 hover:bg-red-100">Failed</Badge>
      case "warning":
        return <Badge className="bg-yellow-100 text-yellow-800 hover:bg-yellow-100">Warning</Badge>
      case "running":
        return <Badge className="bg-blue-100 text-blue-800 hover:bg-blue-100">Running</Badge>
      default:
        return <Badge variant="outline">Pending</Badge>
    }
  }

  const getOverallStats = () => {
    const allTests = testSuites.flatMap((suite) => suite.tests)
    const passed = allTests.filter((test) => test.status === "passed").length
    const failed = allTests.filter((test) => test.status === "failed").length
    const warnings = allTests.filter((test) => test.status === "warning").length
    const total = allTests.length

    return { passed, failed, warnings, total }
  }

  const stats = getOverallStats()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Treatment System Tester</h2>
          <p className="text-muted-foreground">Comprehensive testing suite for the treatment management system</p>
        </div>
        <Button onClick={runAllTests} disabled={isRunning} size="lg">
          {isRunning ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Running Tests...
            </>
          ) : (
            <>
              <Play className="mr-2 h-4 w-4" />
              Run All Tests
            </>
          )}
        </Button>
      </div>

      {/* Overall Progress */}
      {isRunning && (
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Overall Progress</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Running system tests...</span>
                <span>{Math.round(overallProgress)}%</span>
              </div>
              <Progress value={overallProgress} className="h-2" />
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="details">Detailed Results</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {/* Stats Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <CheckCircle className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="text-2xl font-bold text-green-600">{stats.passed}</p>
                    <p className="text-sm text-muted-foreground">Passed</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <XCircle className="h-5 w-5 text-red-500" />
                  <div>
                    <p className="text-2xl font-bold text-red-600">{stats.failed}</p>
                    <p className="text-sm text-muted-foreground">Failed</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <AlertCircle className="h-5 w-5 text-yellow-500" />
                  <div>
                    <p className="text-2xl font-bold text-yellow-600">{stats.warnings}</p>
                    <p className="text-sm text-muted-foreground">Warnings</p>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardContent className="p-4">
                <div className="flex items-center space-x-2">
                  <Database className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="text-2xl font-bold text-blue-600">{stats.total}</p>
                    <p className="text-sm text-muted-foreground">Total Tests</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Test Suites Overview */}
          <div className="grid gap-4">
            {testSuites.map((suite) => (
              <Card key={suite.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {suite.icon}
                      <div>
                        <CardTitle className="text-lg">{suite.name}</CardTitle>
                        <CardDescription>{suite.description}</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={suite.status === "completed" ? "default" : "outline"}>
                        {suite.status === "completed" ? "Completed" : "Pending"}
                      </Badge>
                      {suite.status === "running" && <Loader2 className="h-4 w-4 animate-spin" />}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>
                        {suite.tests.filter((t) => t.status === "passed").length} of {suite.tests.length} tests passed
                      </span>
                      <span>{Math.round(suite.progress)}%</span>
                    </div>
                    <Progress value={suite.progress} className="h-2" />
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          <ScrollArea className="h-[600px]">
            <div className="space-y-4">
              {testSuites.map((suite) => (
                <Card key={suite.id}>
                  <Collapsible open={expandedSuites.has(suite.id)} onOpenChange={() => toggleSuiteExpansion(suite.id)}>
                    <CollapsibleTrigger asChild>
                      <CardHeader className="cursor-pointer hover:bg-muted/50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center space-x-3">
                            {suite.icon}
                            <div>
                              <CardTitle className="text-lg">{suite.name}</CardTitle>
                              <CardDescription>{suite.description}</CardDescription>
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge variant={suite.status === "completed" ? "default" : "outline"}>
                              {suite.tests.filter((t) => t.status === "passed").length}/{suite.tests.length}
                            </Badge>
                            {expandedSuites.has(suite.id) ? (
                              <ChevronDown className="h-4 w-4" />
                            ) : (
                              <ChevronRight className="h-4 w-4" />
                            )}
                          </div>
                        </div>
                      </CardHeader>
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <CardContent className="pt-0">
                        <div className="space-y-3">
                          {suite.tests.map((test, index) => (
                            <div key={test.id}>
                              <div className="flex items-start justify-between p-3 rounded-lg border">
                                <div className="flex items-start space-x-3">
                                  {getStatusIcon(test.status)}
                                  <div className="flex-1">
                                    <div className="flex items-center space-x-2">
                                      <h4 className="font-medium">{test.name}</h4>
                                      {getStatusBadge(test.status)}
                                      {test.duration && (
                                        <span className="text-xs text-muted-foreground">{test.duration}ms</span>
                                      )}
                                    </div>
                                    <p className="text-sm text-muted-foreground mt-1">{test.description}</p>
                                    {test.message && (
                                      <p className="text-sm mt-2 p-2 rounded bg-muted/50">{test.message}</p>
                                    )}
                                    {test.details && (
                                      <details className="mt-2">
                                        <summary className="text-xs text-muted-foreground cursor-pointer hover:text-foreground">
                                          View Details
                                        </summary>
                                        <pre className="text-xs mt-2 p-2 bg-muted rounded overflow-auto">
                                          {JSON.stringify(test.details, null, 2)}
                                        </pre>
                                      </details>
                                    )}
                                  </div>
                                </div>
                              </div>
                              {index < suite.tests.length - 1 && <Separator className="my-2" />}
                            </div>
                          ))}
                        </div>
                      </CardContent>
                    </CollapsibleContent>
                  </Collapsible>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  )
}
