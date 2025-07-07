"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Progress } from "@/components/ui/progress"
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  Play,
  RefreshCw,
  Database,
  Stethoscope,
  Package,
  Tag,
  MapPin,
  Users,
  Activity,
} from "lucide-react"
import { createClient } from "@/lib/supabase"
import { toast } from "sonner"

interface TestResult {
  name: string
  status: "pass" | "fail" | "warning" | "running"
  message: string
  details?: any
  duration?: number
}

interface TestSuite {
  name: string
  description: string
  tests: TestResult[]
  status: "idle" | "running" | "completed"
  progress: number
}

export function TreatmentSystemTester() {
  const [testSuites, setTestSuites] = useState<TestSuite[]>([
    {
      name: "Database Schema",
      description: "Verify all required tables and columns exist",
      tests: [],
      status: "idle",
      progress: 0,
    },
    {
      name: "Treatments",
      description: "Test treatment CRUD operations and relationships",
      tests: [],
      status: "idle",
      progress: 0,
    },
    {
      name: "Add-ons",
      description: "Test add-on functionality and associations",
      tests: [],
      status: "idle",
      progress: 0,
    },
    {
      name: "Categories",
      description: "Test category management and assignments",
      tests: [],
      status: "idle",
      progress: 0,
    },
    {
      name: "Locations",
      description: "Test location-specific treatment configurations",
      tests: [],
      status: "idle",
      progress: 0,
    },
    {
      name: "User Permissions",
      description: "Test user access and location permissions",
      tests: [],
      status: "idle",
      progress: 0,
    },
  ])

  const [isRunning, setIsRunning] = useState(false)
  const [currentSuite, setCurrentSuite] = useState<string | null>(null)
  const [overallProgress, setOverallProgress] = useState(0)

  const supabase = createClient()

  // Helper function to update test results
  const updateTestResult = (suiteName: string, testName: string, result: Partial<TestResult>) => {
    setTestSuites((prev) =>
      prev.map((suite) => {
        if (suite.name === suiteName) {
          const updatedTests = suite.tests.map((test) => (test.name === testName ? { ...test, ...result } : test))

          // If test doesn't exist, add it
          if (!suite.tests.find((test) => test.name === testName)) {
            updatedTests.push({
              name: testName,
              status: "running",
              message: "",
              ...result,
            })
          }

          const completedTests = updatedTests.filter((test) => test.status !== "running").length
          const progress = updatedTests.length > 0 ? (completedTests / updatedTests.length) * 100 : 0

          return {
            ...suite,
            tests: updatedTests,
            progress,
            status: progress === 100 ? "completed" : suite.status,
          }
        }
        return suite
      }),
    )
  }

  // Database Schema Tests
  const runSchemaTests = async () => {
    const suiteName = "Database Schema"
    setTestSuites((prev) =>
      prev.map((suite) => (suite.name === suiteName ? { ...suite, status: "running", tests: [] } : suite)),
    )

    const schemaTests = [
      {
        name: "Treatments Table",
        query: `
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_name = 'treatments' AND table_schema = 'public'
          ORDER BY ordinal_position
        `,
        expectedColumns: [
          "id",
          "name",
          "description",
          "price",
          "duration",
          "category_id",
          "is_active",
          "created_at",
          "updated_at",
        ],
      },
      {
        name: "Treatment Categories Table",
        query: `
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_name = 'treatment_categories' AND table_schema = 'public'
          ORDER BY ordinal_position
        `,
        expectedColumns: ["id", "name", "description", "color", "is_active", "created_at", "updated_at"],
      },
      {
        name: "Treatment Addons Table",
        query: `
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_name = 'treatment_addons' AND table_schema = 'public'
          ORDER BY ordinal_position
        `,
        expectedColumns: ["id", "name", "description", "price", "is_active", "created_at", "updated_at"],
      },
      {
        name: "Location Treatments Table",
        query: `
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_name = 'location_treatments' AND table_schema = 'public'
          ORDER BY ordinal_position
        `,
        expectedColumns: [
          "id",
          "location_id",
          "treatment_id",
          "is_available",
          "custom_price",
          "created_at",
          "updated_at",
        ],
      },
      {
        name: "User Location Assignments Table",
        query: `
          SELECT column_name, data_type, is_nullable 
          FROM information_schema.columns 
          WHERE table_name = 'user_location_assignments' AND table_schema = 'public'
          ORDER BY ordinal_position
        `,
        expectedColumns: ["id", "user_id", "location_id", "assigned_at", "assigned_by"],
      },
    ]

    for (const test of schemaTests) {
      updateTestResult(suiteName, test.name, { status: "running", message: "Checking table structure..." })

      try {
        const { data, error } = await supabase.rpc("execute_sql", { sql_query: test.query })

        if (error) {
          updateTestResult(suiteName, test.name, {
            status: "fail",
            message: `Query failed: ${error.message}`,
            details: error,
          })
          continue
        }

        const columns = data?.map((row: any) => row.column_name) || []
        const missingColumns = test.expectedColumns.filter((col) => !columns.includes(col))

        if (missingColumns.length === 0) {
          updateTestResult(suiteName, test.name, {
            status: "pass",
            message: `All required columns present (${columns.length} columns)`,
            details: { columns, expected: test.expectedColumns },
          })
        } else {
          updateTestResult(suiteName, test.name, {
            status: "warning",
            message: `Missing columns: ${missingColumns.join(", ")}`,
            details: { columns, missing: missingColumns, expected: test.expectedColumns },
          })
        }
      } catch (error) {
        updateTestResult(suiteName, test.name, {
          status: "fail",
          message: `Test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          details: error,
        })
      }
    }
  }

  // Treatment Tests
  const runTreatmentTests = async () => {
    const suiteName = "Treatments"
    setTestSuites((prev) =>
      prev.map((suite) => (suite.name === suiteName ? { ...suite, status: "running", tests: [] } : suite)),
    )

    const tests = [
      {
        name: "Fetch All Treatments",
        test: async () => {
          const { data, error } = await supabase.from("treatments").select("*").limit(10)

          if (error) throw error
          return { count: data?.length || 0, data }
        },
      },
      {
        name: "Fetch Treatments with Categories",
        test: async () => {
          const { data, error } = await supabase
            .from("treatments")
            .select(`
              *,
              treatment_categories (
                id,
                name,
                color
              )
            `)
            .limit(5)

          if (error) throw error
          return { count: data?.length || 0, withCategories: data?.filter((t) => t.treatment_categories).length || 0 }
        },
      },
      {
        name: "Create Test Treatment",
        test: async () => {
          const testTreatment = {
            name: `Test Treatment ${Date.now()}`,
            description: "Test treatment for system validation",
            price: 99.99,
            duration: 60,
            is_active: true,
          }

          const { data, error } = await supabase.from("treatments").insert(testTreatment).select().single()

          if (error) throw error

          // Clean up
          await supabase.from("treatments").delete().eq("id", data.id)

          return { created: data.id, name: data.name }
        },
      },
      {
        name: "Treatment Price Validation",
        test: async () => {
          const { data, error } = await supabase
            .from("treatments")
            .select("id, name, price")
            .not("price", "is", null)
            .limit(10)

          if (error) throw error

          const invalidPrices = data?.filter((t) => t.price <= 0) || []
          return {
            total: data?.length || 0,
            invalid: invalidPrices.length,
            validPrices: data?.filter((t) => t.price > 0).length || 0,
          }
        },
      },
    ]

    for (const test of tests) {
      updateTestResult(suiteName, test.name, { status: "running", message: "Running test..." })

      try {
        const startTime = Date.now()
        const result = await test.test()
        const duration = Date.now() - startTime

        updateTestResult(suiteName, test.name, {
          status: "pass",
          message: `Test completed successfully`,
          details: result,
          duration,
        })
      } catch (error) {
        updateTestResult(suiteName, test.name, {
          status: "fail",
          message: `Test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          details: error,
        })
      }
    }
  }

  // Add-on Tests
  const runAddonTests = async () => {
    const suiteName = "Add-ons"
    setTestSuites((prev) =>
      prev.map((suite) => (suite.name === suiteName ? { ...suite, status: "running", tests: [] } : suite)),
    )

    const tests = [
      {
        name: "Fetch All Add-ons",
        test: async () => {
          const { data, error } = await supabase.from("treatment_addons").select("*").limit(10)

          if (error) throw error
          return { count: data?.length || 0, data }
        },
      },
      {
        name: "Add-on Associations",
        test: async () => {
          const { data, error } = await supabase
            .from("addon_associations")
            .select(`
              *,
              treatment_addons (name),
              treatments (name)
            `)
            .limit(10)

          if (error) throw error
          return { associations: data?.length || 0 }
        },
      },
      {
        name: "Create Test Add-on",
        test: async () => {
          const testAddon = {
            name: `Test Addon ${Date.now()}`,
            description: "Test addon for system validation",
            price: 25.0,
            is_active: true,
          }

          const { data, error } = await supabase.from("treatment_addons").insert(testAddon).select().single()

          if (error) throw error

          // Clean up
          await supabase.from("treatment_addons").delete().eq("id", data.id)

          return { created: data.id, name: data.name }
        },
      },
    ]

    for (const test of tests) {
      updateTestResult(suiteName, test.name, { status: "running", message: "Running test..." })

      try {
        const startTime = Date.now()
        const result = await test.test()
        const duration = Date.now() - startTime

        updateTestResult(suiteName, test.name, {
          status: "pass",
          message: `Test completed successfully`,
          details: result,
          duration,
        })
      } catch (error) {
        updateTestResult(suiteName, test.name, {
          status: "fail",
          message: `Test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          details: error,
        })
      }
    }
  }

  // Category Tests
  const runCategoryTests = async () => {
    const suiteName = "Categories"
    setTestSuites((prev) =>
      prev.map((suite) => (suite.name === suiteName ? { ...suite, status: "running", tests: [] } : suite)),
    )

    const tests = [
      {
        name: "Fetch All Categories",
        test: async () => {
          const { data, error } = await supabase.from("treatment_categories").select("*")

          if (error) throw error
          return { count: data?.length || 0, data }
        },
      },
      {
        name: "Categories with Treatments",
        test: async () => {
          const { data, error } = await supabase.from("treatment_categories").select(`
              *,
              treatments (
                id,
                name,
                price
              )
            `)

          if (error) throw error

          const categoriesWithTreatments = data?.filter((cat) => cat.treatments && cat.treatments.length > 0) || []

          return {
            totalCategories: data?.length || 0,
            withTreatments: categoriesWithTreatments.length,
            totalTreatments: data?.reduce((sum, cat) => sum + (cat.treatments?.length || 0), 0) || 0,
          }
        },
      },
      {
        name: "Create Test Category",
        test: async () => {
          const testCategory = {
            name: `Test Category ${Date.now()}`,
            description: "Test category for system validation",
            color: "#FF5733",
            is_active: true,
          }

          const { data, error } = await supabase.from("treatment_categories").insert(testCategory).select().single()

          if (error) throw error

          // Clean up
          await supabase.from("treatment_categories").delete().eq("id", data.id)

          return { created: data.id, name: data.name, color: data.color }
        },
      },
    ]

    for (const test of tests) {
      updateTestResult(suiteName, test.name, { status: "running", message: "Running test..." })

      try {
        const startTime = Date.now()
        const result = await test.test()
        const duration = Date.now() - startTime

        updateTestResult(suiteName, test.name, {
          status: "pass",
          message: `Test completed successfully`,
          details: result,
          duration,
        })
      } catch (error) {
        updateTestResult(suiteName, test.name, {
          status: "fail",
          message: `Test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          details: error,
        })
      }
    }
  }

  // Location Tests
  const runLocationTests = async () => {
    const suiteName = "Locations"
    setTestSuites((prev) =>
      prev.map((suite) => (suite.name === suiteName ? { ...suite, status: "running", tests: [] } : suite)),
    )

    const tests = [
      {
        name: "Fetch All Locations",
        test: async () => {
          const { data, error } = await supabase.from("locations").select("*")

          if (error) throw error
          return { count: data?.length || 0, active: data?.filter((l) => l.is_active).length || 0 }
        },
      },
      {
        name: "Location Treatment Assignments",
        test: async () => {
          const { data, error } = await supabase
            .from("location_treatments")
            .select(`
              *,
              locations (name, city),
              treatments (name, price)
            `)
            .limit(10)

          if (error) throw error
          return { assignments: data?.length || 0 }
        },
      },
      {
        name: "Location-Specific Pricing",
        test: async () => {
          const { data, error } = await supabase
            .from("location_treatments")
            .select("*")
            .not("custom_price", "is", null)
            .limit(10)

          if (error) throw error
          return { customPricing: data?.length || 0 }
        },
      },
    ]

    for (const test of tests) {
      updateTestResult(suiteName, test.name, { status: "running", message: "Running test..." })

      try {
        const startTime = Date.now()
        const result = await test.test()
        const duration = Date.now() - startTime

        updateTestResult(suiteName, test.name, {
          status: "pass",
          message: `Test completed successfully`,
          details: result,
          duration,
        })
      } catch (error) {
        updateTestResult(suiteName, test.name, {
          status: "fail",
          message: `Test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          details: error,
        })
      }
    }
  }

  // User Permission Tests
  const runUserPermissionTests = async () => {
    const suiteName = "User Permissions"
    setTestSuites((prev) =>
      prev.map((suite) => (suite.name === suiteName ? { ...suite, status: "running", tests: [] } : suite)),
    )

    const tests = [
      {
        name: "User Profiles",
        test: async () => {
          const { data, error } = await supabase.from("user_profiles").select("*").limit(10)

          if (error) throw error
          return {
            total: data?.length || 0,
            active: data?.filter((u) => u.is_active).length || 0,
            admins: data?.filter((u) => u.role === "admin").length || 0,
          }
        },
      },
      {
        name: "User Location Assignments",
        test: async () => {
          const { data, error } = await supabase
            .from("user_location_assignments")
            .select(`
              *,
              user_profiles (email, role),
              locations (name, city)
            `)
            .limit(10)

          if (error) throw error
          return { assignments: data?.length || 0 }
        },
      },
      {
        name: "Effective Locations Function",
        test: async () => {
          // Get a test user
          const { data: users } = await supabase.from("user_profiles").select("id").limit(1)

          if (!users || users.length === 0) {
            throw new Error("No users found for testing")
          }

          const { data, error } = await supabase.rpc("get_user_effective_locations", {
            target_user_id: users[0].id,
          })

          if (error) throw error
          return { effectiveLocations: data?.length || 0, userId: users[0].id }
        },
      },
    ]

    for (const test of tests) {
      updateTestResult(suiteName, test.name, { status: "running", message: "Running test..." })

      try {
        const startTime = Date.now()
        const result = await test.test()
        const duration = Date.now() - startTime

        updateTestResult(suiteName, test.name, {
          status: "pass",
          message: `Test completed successfully`,
          details: result,
          duration,
        })
      } catch (error) {
        updateTestResult(suiteName, test.name, {
          status: "fail",
          message: `Test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
          details: error,
        })
      }
    }
  }

  // Run all tests
  const runAllTests = async () => {
    setIsRunning(true)
    setOverallProgress(0)

    const testRunners = [
      { name: "Database Schema", runner: runSchemaTests },
      { name: "Treatments", runner: runTreatmentTests },
      { name: "Add-ons", runner: runAddonTests },
      { name: "Categories", runner: runCategoryTests },
      { name: "Locations", runner: runLocationTests },
      { name: "User Permissions", runner: runUserPermissionTests },
    ]

    try {
      for (let i = 0; i < testRunners.length; i++) {
        const { name, runner } = testRunners[i]
        setCurrentSuite(name)

        await runner()

        const progress = ((i + 1) / testRunners.length) * 100
        setOverallProgress(progress)
      }

      toast.success("All tests completed!")
    } catch (error) {
      toast.error("Test execution failed")
      console.error("Test execution error:", error)
    } finally {
      setIsRunning(false)
      setCurrentSuite(null)
    }
  }

  // Reset all tests
  const resetTests = () => {
    setTestSuites((prev) =>
      prev.map((suite) => ({
        ...suite,
        tests: [],
        status: "idle",
        progress: 0,
      })),
    )
    setOverallProgress(0)
    setCurrentSuite(null)
  }

  // Get status icon
  const getStatusIcon = (status: TestResult["status"]) => {
    switch (status) {
      case "pass":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "fail":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case "running":
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />
      default:
        return <div className="h-4 w-4" />
    }
  }

  // Get suite icon
  const getSuiteIcon = (suiteName: string) => {
    switch (suiteName) {
      case "Database Schema":
        return <Database className="h-5 w-5" />
      case "Treatments":
        return <Stethoscope className="h-5 w-5" />
      case "Add-ons":
        return <Package className="h-5 w-5" />
      case "Categories":
        return <Tag className="h-5 w-5" />
      case "Locations":
        return <MapPin className="h-5 w-5" />
      case "User Permissions":
        return <Users className="h-5 w-5" />
      default:
        return <Activity className="h-5 w-5" />
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Treatment System Tester</h2>
          <p className="text-muted-foreground">
            Comprehensive testing suite for treatments, add-ons, categories, and system functionality
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={resetTests} variant="outline" disabled={isRunning}>
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Button onClick={runAllTests} disabled={isRunning}>
            <Play className="h-4 w-4 mr-2" />
            {isRunning ? "Running Tests..." : "Run All Tests"}
          </Button>
        </div>
      </div>

      {isRunning && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Activity className="h-5 w-5" />
              Test Progress
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Overall Progress</span>
                <span>{Math.round(overallProgress)}%</span>
              </div>
              <Progress value={overallProgress} className="w-full" />
              {currentSuite && <p className="text-sm text-muted-foreground">Currently running: {currentSuite}</p>}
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
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {testSuites.map((suite) => {
              const passedTests = suite.tests.filter((test) => test.status === "pass").length
              const failedTests = suite.tests.filter((test) => test.status === "fail").length
              const warningTests = suite.tests.filter((test) => test.status === "warning").length
              const totalTests = suite.tests.length

              return (
                <Card key={suite.name}>
                  <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                    <CardTitle className="text-sm font-medium flex items-center gap-2">
                      {getSuiteIcon(suite.name)}
                      {suite.name}
                    </CardTitle>
                    <Badge
                      variant={
                        suite.status === "completed"
                          ? failedTests > 0
                            ? "destructive"
                            : warningTests > 0
                              ? "secondary"
                              : "default"
                          : suite.status === "running"
                            ? "secondary"
                            : "outline"
                      }
                    >
                      {suite.status === "idle"
                        ? "Ready"
                        : suite.status === "running"
                          ? "Running"
                          : suite.status === "completed"
                            ? "Complete"
                            : suite.status}
                    </Badge>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{totalTests > 0 ? `${passedTests}/${totalTests}` : "0"}</div>
                    <p className="text-xs text-muted-foreground">{suite.description}</p>
                    {suite.progress > 0 && (
                      <div className="mt-2">
                        <Progress value={suite.progress} className="w-full h-2" />
                      </div>
                    )}
                    {totalTests > 0 && (
                      <div className="flex gap-2 mt-2">
                        {passedTests > 0 && (
                          <Badge variant="default" className="text-xs">
                            {passedTests} passed
                          </Badge>
                        )}
                        {failedTests > 0 && (
                          <Badge variant="destructive" className="text-xs">
                            {failedTests} failed
                          </Badge>
                        )}
                        {warningTests > 0 && (
                          <Badge variant="secondary" className="text-xs">
                            {warningTests} warnings
                          </Badge>
                        )}
                      </div>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          {testSuites.map((suite) => (
            <Card key={suite.name}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  {getSuiteIcon(suite.name)}
                  {suite.name}
                </CardTitle>
                <CardDescription>{suite.description}</CardDescription>
              </CardHeader>
              <CardContent>
                {suite.tests.length === 0 ? (
                  <p className="text-muted-foreground text-center py-4">
                    No tests run yet. Click "Run All Tests" to begin.
                  </p>
                ) : (
                  <ScrollArea className="h-64">
                    <div className="space-y-3">
                      {suite.tests.map((test, index) => (
                        <div key={index} className="flex items-start gap-3 p-3 border rounded-lg">
                          <div className="mt-0.5">{getStatusIcon(test.status)}</div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between">
                              <h4 className="font-medium">{test.name}</h4>
                              {test.duration && (
                                <span className="text-xs text-muted-foreground">{test.duration}ms</span>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground mt-1">{test.message}</p>
                            {test.details && (
                              <details className="mt-2">
                                <summary className="text-xs cursor-pointer text-blue-600 hover:text-blue-800">
                                  View Details
                                </summary>
                                <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto max-h-32">
                                  {JSON.stringify(test.details, null, 2)}
                                </pre>
                              </details>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </ScrollArea>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
