"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Progress } from "@/components/ui/progress"
import { CheckCircle, XCircle, AlertCircle, Play, RefreshCw } from "lucide-react"
import { toast } from "@/hooks/use-toast"
import { supabase } from "@/lib/supabase"

interface TestResult {
  name: string
  status: "pass" | "fail" | "warning" | "pending"
  message: string
  details?: string
}

interface TestSuite {
  name: string
  tests: TestResult[]
  status: "pass" | "fail" | "warning" | "pending"
}

export function TreatmentSystemTester() {
  const [testSuites, setTestSuites] = useState<TestSuite[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [progress, setProgress] = useState(0)

  const runAllTests = async () => {
    setIsRunning(true)
    setProgress(0)

    const suites: TestSuite[] = [
      {
        name: "Database Schema Tests",
        tests: [],
        status: "pending",
      },
      {
        name: "Treatment Management Tests",
        tests: [],
        status: "pending",
      },
      {
        name: "Add-on Management Tests",
        tests: [],
        status: "pending",
      },
      {
        name: "Category Management Tests",
        tests: [],
        status: "pending",
      },
      {
        name: "Association Tests",
        tests: [],
        status: "pending",
      },
    ]

    setTestSuites(suites)

    try {
      // Test 1: Database Schema
      setProgress(10)
      suites[0].tests = await runSchemaTests()
      suites[0].status = suites[0].tests.every((t) => t.status === "pass") ? "pass" : "fail"

      // Test 2: Treatment Management
      setProgress(30)
      suites[1].tests = await runTreatmentTests()
      suites[1].status = suites[1].tests.every((t) => t.status === "pass") ? "pass" : "fail"

      // Test 3: Add-on Management
      setProgress(50)
      suites[2].tests = await runAddonTests()
      suites[2].status = suites[2].tests.every((t) => t.status === "pass") ? "pass" : "fail"

      // Test 4: Category Management
      setProgress(70)
      suites[3].tests = await runCategoryTests()
      suites[3].status = suites[3].tests.every((t) => t.status === "pass") ? "pass" : "fail"

      // Test 5: Association Tests
      setProgress(90)
      suites[4].tests = await runAssociationTests()
      suites[4].status = suites[4].tests.every((t) => t.status === "pass") ? "pass" : "fail"

      setProgress(100)
      setTestSuites([...suites])

      toast({
        title: "Tests Completed",
        description: "All system tests have been executed",
      })
    } catch (error) {
      console.error("Error running tests:", error)
      toast({
        title: "Test Error",
        description: "An error occurred while running tests",
        variant: "destructive",
      })
    } finally {
      setIsRunning(false)
    }
  }

  const runSchemaTests = async (): Promise<TestResult[]> => {
    const tests: TestResult[] = []

    try {
      // Test treatments table
      const { data: treatments, error: treatmentsError } = await supabase
        .from("treatments")
        .select("id, name, duration, base_price, treatment_categories, is_active, consent_required")
        .limit(1)

      tests.push({
        name: "Treatments Table Schema",
        status: treatmentsError ? "fail" : "pass",
        message: treatmentsError
          ? `Error: ${treatmentsError.message}`
          : "Treatments table accessible with correct schema",
      })

      // Test treatment_addons table
      const { data: addons, error: addonsError } = await supabase
        .from("treatment_addons")
        .select("id, name, duration, base_price, treatment_id, is_active, consent_required")
        .limit(1)

      tests.push({
        name: "Treatment Addons Table Schema",
        status: addonsError ? "fail" : "pass",
        message: addonsError
          ? `Error: ${addonsError.message}`
          : "Treatment addons table accessible with correct schema",
      })

      // Test treatment_categories table
      const { data: categories, error: categoriesError } = await supabase
        .from("treatment_categories")
        .select("id, name, color, is_active")
        .limit(1)

      tests.push({
        name: "Treatment Categories Table Schema",
        status: categoriesError ? "fail" : "pass",
        message: categoriesError
          ? `Error: ${categoriesError.message}`
          : "Treatment categories table accessible with correct schema",
      })

      // Test treatment_addon_associations table
      const { data: associations, error: associationsError } = await supabase
        .from("treatment_addon_associations")
        .select("id, treatment_id, addon_id, is_active")
        .limit(1)

      tests.push({
        name: "Treatment Addon Associations Table Schema",
        status: associationsError ? "fail" : "pass",
        message: associationsError
          ? `Error: ${associationsError.message}`
          : "Treatment addon associations table accessible with correct schema",
      })
    } catch (error) {
      tests.push({
        name: "Schema Test Error",
        status: "fail",
        message: `Unexpected error: ${error}`,
      })
    }

    return tests
  }

  const runTreatmentTests = async (): Promise<TestResult[]> => {
    const tests: TestResult[] = []

    try {
      // Test treatment creation
      const testTreatment = {
        name: `Test Treatment ${Date.now()}`,
        description: "Test treatment for system validation",
        duration: 60,
        base_price: 100.0,
        is_active: true,
        consent_required: false,
      }

      const { data: createdTreatment, error: createError } = await supabase
        .from("treatments")
        .insert([testTreatment])
        .select()
        .single()

      if (createError) {
        tests.push({
          name: "Treatment Creation",
          status: "fail",
          message: `Failed to create treatment: ${createError.message}`,
        })
      } else {
        tests.push({
          name: "Treatment Creation",
          status: "pass",
          message: "Successfully created test treatment",
        })

        // Test treatment update
        const { error: updateError } = await supabase
          .from("treatments")
          .update({ description: "Updated test treatment" })
          .eq("id", createdTreatment.id)

        tests.push({
          name: "Treatment Update",
          status: updateError ? "fail" : "pass",
          message: updateError
            ? `Failed to update treatment: ${updateError.message}`
            : "Successfully updated treatment",
        })

        // Test treatment deletion (soft delete)
        const { error: deleteError } = await supabase
          .from("treatments")
          .update({ is_active: false })
          .eq("id", createdTreatment.id)

        tests.push({
          name: "Treatment Soft Delete",
          status: deleteError ? "fail" : "pass",
          message: deleteError
            ? `Failed to soft delete treatment: ${deleteError.message}`
            : "Successfully soft deleted treatment",
        })

        // Clean up - hard delete the test treatment
        await supabase.from("treatments").delete().eq("id", createdTreatment.id)
      }

      // Test treatment retrieval with categories
      const { data: treatmentsWithCategories, error: retrieveError } = await supabase
        .from("treatments")
        .select(`
          *,
          category:treatment_categories!treatment_categories(
            id,
            name,
            color
          )
        `)
        .limit(5)

      tests.push({
        name: "Treatment Retrieval with Categories",
        status: retrieveError ? "fail" : "pass",
        message: retrieveError
          ? `Failed to retrieve treatments with categories: ${retrieveError.message}`
          : `Successfully retrieved ${treatmentsWithCategories?.length || 0} treatments with category data`,
      })
    } catch (error) {
      tests.push({
        name: "Treatment Test Error",
        status: "fail",
        message: `Unexpected error: ${error}`,
      })
    }

    return tests
  }

  const runAddonTests = async (): Promise<TestResult[]> => {
    const tests: TestResult[] = []

    try {
      // Test addon creation
      const testAddon = {
        name: `Test Addon ${Date.now()}`,
        description: "Test addon for system validation",
        duration: 15,
        base_price: 25.0,
        is_active: true,
        consent_required: false,
      }

      const { data: createdAddon, error: createError } = await supabase
        .from("treatment_addons")
        .insert([testAddon])
        .select()
        .single()

      if (createError) {
        tests.push({
          name: "Addon Creation",
          status: "fail",
          message: `Failed to create addon: ${createError.message}`,
        })
      } else {
        tests.push({
          name: "Addon Creation",
          status: "pass",
          message: "Successfully created test addon",
        })

        // Test addon update
        const { error: updateError } = await supabase
          .from("treatment_addons")
          .update({ description: "Updated test addon" })
          .eq("id", createdAddon.id)

        tests.push({
          name: "Addon Update",
          status: updateError ? "fail" : "pass",
          message: updateError ? `Failed to update addon: ${updateError.message}` : "Successfully updated addon",
        })

        // Clean up
        await supabase.from("treatment_addons").delete().eq("id", createdAddon.id)
      }

      // Test addon retrieval
      const { data: addons, error: retrieveError } = await supabase
        .from("treatment_addons")
        .select("*")
        .eq("is_active", true)
        .limit(5)

      tests.push({
        name: "Addon Retrieval",
        status: retrieveError ? "fail" : "pass",
        message: retrieveError
          ? `Failed to retrieve addons: ${retrieveError.message}`
          : `Successfully retrieved ${addons?.length || 0} active addons`,
      })
    } catch (error) {
      tests.push({
        name: "Addon Test Error",
        status: "fail",
        message: `Unexpected error: ${error}`,
      })
    }

    return tests
  }

  const runCategoryTests = async (): Promise<TestResult[]> => {
    const tests: TestResult[] = []

    try {
      // Test category retrieval
      const { data: categories, error: retrieveError } = await supabase
        .from("treatment_categories")
        .select("*")
        .eq("is_active", true)

      tests.push({
        name: "Category Retrieval",
        status: retrieveError ? "fail" : "pass",
        message: retrieveError
          ? `Failed to retrieve categories: ${retrieveError.message}`
          : `Successfully retrieved ${categories?.length || 0} active categories`,
      })

      // Test category-treatment relationship
      const { data: treatmentsWithCategories, error: relationError } = await supabase
        .from("treatments")
        .select(`
          id,
          name,
          treatment_categories,
          category:treatment_categories!treatment_categories(name, color)
        `)
        .not("treatment_categories", "is", null)
        .limit(5)

      tests.push({
        name: "Category-Treatment Relationship",
        status: relationError ? "fail" : "pass",
        message: relationError
          ? `Failed to test category relationships: ${relationError.message}`
          : `Successfully verified category relationships for ${treatmentsWithCategories?.length || 0} treatments`,
      })
    } catch (error) {
      tests.push({
        name: "Category Test Error",
        status: "fail",
        message: `Unexpected error: ${error}`,
      })
    }

    return tests
  }

  const runAssociationTests = async (): Promise<TestResult[]> => {
    const tests: TestResult[] = []

    try {
      // Test association retrieval
      const { data: associations, error: retrieveError } = await supabase
        .from("treatment_addon_associations")
        .select("*")
        .eq("is_active", true)
        .limit(10)

      tests.push({
        name: "Association Retrieval",
        status: retrieveError ? "fail" : "pass",
        message: retrieveError
          ? `Failed to retrieve associations: ${retrieveError.message}`
          : `Successfully retrieved ${associations?.length || 0} active associations`,
      })

      // Test association with treatment and addon data
      const { data: associationsWithData, error: joinError } = await supabase
        .from("treatment_addon_associations")
        .select(`
          *,
          treatments(name),
          treatment_addons(name)
        `)
        .eq("is_active", true)
        .limit(5)

      tests.push({
        name: "Association with Related Data",
        status: joinError ? "fail" : "pass",
        message: joinError
          ? `Failed to retrieve associations with related data: ${joinError.message}`
          : `Successfully retrieved ${associationsWithData?.length || 0} associations with treatment and addon data`,
      })

      // Test association count per treatment
      const { data: treatments, error: treatmentError } = await supabase
        .from("treatments")
        .select("id, name")
        .eq("is_active", true)
        .limit(3)

      if (!treatmentError && treatments) {
        for (const treatment of treatments) {
          const { data: count, error: countError } = await supabase
            .from("treatment_addon_associations")
            .select("id")
            .eq("treatment_id", treatment.id)
            .eq("is_active", true)

          if (!countError) {
            tests.push({
              name: `Association Count for ${treatment.name}`,
              status: "pass",
              message: `Treatment has ${count?.length || 0} associated addons`,
            })
          }
        }
      }
    } catch (error) {
      tests.push({
        name: "Association Test Error",
        status: "fail",
        message: `Unexpected error: ${error}`,
      })
    }

    return tests
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "pass":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "fail":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "pass":
        return <Badge className="bg-green-500">Pass</Badge>
      case "fail":
        return <Badge variant="destructive">Fail</Badge>
      case "warning":
        return <Badge className="bg-yellow-500">Warning</Badge>
      default:
        return <Badge variant="secondary">Pending</Badge>
    }
  }

  const overallStatus =
    testSuites.length > 0 ? (testSuites.every((s) => s.status === "pass") ? "pass" : "fail") : "pending"

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold">Treatment System Tester</h3>
          <p className="text-sm text-muted-foreground">Comprehensive testing of all treatment system components</p>
        </div>
        <Button onClick={runAllTests} disabled={isRunning}>
          {isRunning ? (
            <>
              <RefreshCw className="mr-2 h-4 w-4 animate-spin" />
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

      {isRunning && (
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <span>Running tests...</span>
            <span>{progress}%</span>
          </div>
          <Progress value={progress} className="w-full" />
        </div>
      )}

      {testSuites.length > 0 && (
        <Alert>
          <div className="flex items-center space-x-2">
            {getStatusIcon(overallStatus)}
            <AlertDescription>
              Overall Status: {getStatusBadge(overallStatus)} - {testSuites.filter((s) => s.status === "pass").length}/
              {testSuites.length} test suites passed
            </AlertDescription>
          </div>
        </Alert>
      )}

      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="details">Detailed Results</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4">
            {testSuites.map((suite, index) => (
              <Card key={index}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">{suite.name}</CardTitle>
                    {getStatusBadge(suite.status)}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="text-sm text-muted-foreground">
                    {suite.tests.filter((t) => t.status === "pass").length}/{suite.tests.length} tests passed
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          {testSuites.map((suite, suiteIndex) => (
            <Card key={suiteIndex}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">{suite.name}</CardTitle>
                  {getStatusBadge(suite.status)}
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {suite.tests.map((test, testIndex) => (
                  <div key={testIndex} className="flex items-start space-x-3 p-3 border rounded-lg">
                    {getStatusIcon(test.status)}
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium text-sm">{test.name}</span>
                        {getStatusBadge(test.status)}
                      </div>
                      <p className="text-sm text-muted-foreground">{test.message}</p>
                      {test.details && <p className="text-xs text-muted-foreground">{test.details}</p>}
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          ))}
        </TabsContent>
      </Tabs>
    </div>
  )
}
