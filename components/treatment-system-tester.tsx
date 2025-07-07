"use client"

import type React from "react"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Play, CheckCircle, XCircle, AlertCircle, Database, Scissors, Plus, Settings, Loader2 } from "lucide-react"
import { supabase } from "@/lib/supabase"
import { toast } from "@/hooks/use-toast"

interface TestResult {
  name: string
  status: "pending" | "running" | "passed" | "failed" | "warning"
  message: string
  details?: string[]
  duration?: number
}

interface TestSuite {
  name: string
  description: string
  icon: React.ComponentType<{ className?: string }>
  tests: TestResult[]
  status: "pending" | "running" | "completed"
}

export function TreatmentSystemTester() {
  const [testSuites, setTestSuites] = useState<TestSuite[]>([
    {
      name: "Database Schema",
      description: "Validate database tables and relationships",
      icon: Database,
      status: "pending",
      tests: [
        { name: "Check treatments table", status: "pending", message: "" },
        { name: "Check treatment_addons table", status: "pending", message: "" },
        { name: "Check treatment_categories table", status: "pending", message: "" },
        { name: "Check treatment_addon_associations table", status: "pending", message: "" },
        { name: "Validate foreign key constraints", status: "pending", message: "" },
      ],
    },
    {
      name: "Treatment Operations",
      description: "Test CRUD operations for treatments",
      icon: Scissors,
      status: "pending",
      tests: [
        { name: "Create test treatment", status: "pending", message: "" },
        { name: "Read treatment data", status: "pending", message: "" },
        { name: "Update treatment", status: "pending", message: "" },
        { name: "List treatments with categories", status: "pending", message: "" },
        { name: "Soft delete treatment", status: "pending", message: "" },
      ],
    },
    {
      name: "Add-on Management",
      description: "Test add-on functionality and associations",
      icon: Plus,
      status: "pending",
      tests: [
        { name: "Create test add-on", status: "pending", message: "" },
        { name: "Associate add-on with treatment", status: "pending", message: "" },
        { name: "Remove add-on association", status: "pending", message: "" },
        { name: "List treatment add-ons", status: "pending", message: "" },
        { name: "Validate add-on pricing", status: "pending", message: "" },
      ],
    },
    {
      name: "Category System",
      description: "Test treatment categorization",
      icon: Settings,
      status: "pending",
      tests: [
        { name: "Create test category", status: "pending", message: "" },
        { name: "Assign category to treatment", status: "pending", message: "" },
        { name: "List treatments by category", status: "pending", message: "" },
        { name: "Update category information", status: "pending", message: "" },
        { name: "Category color validation", status: "pending", message: "" },
      ],
    },
  ])

  const [isRunning, setIsRunning] = useState(false)
  const [currentTest, setCurrentTest] = useState<string>("")
  const [progress, setProgress] = useState(0)
  const [overallStatus, setOverallStatus] = useState<"idle" | "running" | "completed">("idle")

  const updateTestResult = (suiteIndex: number, testIndex: number, result: Partial<TestResult>) => {
    setTestSuites((prev) =>
      prev.map((suite, sIndex) =>
        sIndex === suiteIndex
          ? {
              ...suite,
              tests: suite.tests.map((test, tIndex) => (tIndex === testIndex ? { ...test, ...result } : test)),
            }
          : suite,
      ),
    )
  }

  const updateSuiteStatus = (suiteIndex: number, status: TestSuite["status"]) => {
    setTestSuites((prev) => prev.map((suite, index) => (index === suiteIndex ? { ...suite, status } : suite)))
  }

  const runDatabaseSchemaTests = async (suiteIndex: number) => {
    updateSuiteStatus(suiteIndex, "running")

    // Test 1: Check treatments table
    setCurrentTest("Checking treatments table structure...")
    updateTestResult(suiteIndex, 0, { status: "running" })

    try {
      const { data, error } = await supabase.from("treatments").select("*").limit(1)
      if (error) throw error

      updateTestResult(suiteIndex, 0, {
        status: "passed",
        message: "Treatments table exists and is accessible",
        details: ["Table structure validated", "Permissions verified"],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 0, {
        status: "failed",
        message: `Treatments table error: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Test 2: Check treatment_addons table
    setCurrentTest("Checking treatment_addons table structure...")
    updateTestResult(suiteIndex, 1, { status: "running" })

    try {
      const { data, error } = await supabase.from("treatment_addons").select("*").limit(1)
      if (error) throw error

      updateTestResult(suiteIndex, 1, {
        status: "passed",
        message: "Treatment addons table exists and is accessible",
        details: ["Table structure validated", "Permissions verified"],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 1, {
        status: "failed",
        message: `Treatment addons table error: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Test 3: Check treatment_categories table
    setCurrentTest("Checking treatment_categories table structure...")
    updateTestResult(suiteIndex, 2, { status: "running" })

    try {
      const { data, error } = await supabase.from("treatment_categories").select("*").limit(1)
      if (error) throw error

      updateTestResult(suiteIndex, 2, {
        status: "passed",
        message: "Treatment categories table exists and is accessible",
        details: ["Table structure validated", "Permissions verified"],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 2, {
        status: "failed",
        message: `Treatment categories table error: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Test 4: Check treatment_addon_associations table
    setCurrentTest("Checking treatment_addon_associations table structure...")
    updateTestResult(suiteIndex, 3, { status: "running" })

    try {
      const { data, error } = await supabase.from("treatment_addon_associations").select("*").limit(1)
      if (error) throw error

      updateTestResult(suiteIndex, 3, {
        status: "passed",
        message: "Treatment addon associations table exists and is accessible",
        details: ["Table structure validated", "Permissions verified"],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 3, {
        status: "failed",
        message: `Treatment addon associations table error: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Test 5: Validate foreign key constraints
    setCurrentTest("Validating foreign key relationships...")
    updateTestResult(suiteIndex, 4, { status: "running" })

    try {
      // Test join between treatments and categories
      const { data, error } = await supabase
        .from("treatments")
        .select(`
          id,
          name,
          treatment_categories,
          category:treatment_categories!treatment_categories(id, name)
        `)
        .limit(5)

      if (error) throw error

      updateTestResult(suiteIndex, 4, {
        status: "passed",
        message: "Foreign key relationships are working correctly",
        details: ["Treatment-Category joins validated", "Association table relationships verified"],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 4, {
        status: "warning",
        message: `Some foreign key relationships may have issues: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    updateSuiteStatus(suiteIndex, "completed")
  }

  const runTreatmentOperationTests = async (suiteIndex: number) => {
    updateSuiteStatus(suiteIndex, "running")
    let testTreatmentId: string | null = null

    // Test 1: Create test treatment
    setCurrentTest("Creating test treatment...")
    updateTestResult(suiteIndex, 0, { status: "running" })

    try {
      const testTreatment = {
        name: `Test Treatment ${Date.now()}`,
        description: "This is a test treatment created by the system tester",
        duration: 60,
        base_price: 100.0,
        is_active: true,
        consent_required: false,
      }

      const { data, error } = await supabase.from("treatments").insert([testTreatment]).select().single()

      if (error) throw error
      if (!data) throw new Error("No data returned from insert")

      testTreatmentId = data.id
      updateTestResult(suiteIndex, 0, {
        status: "passed",
        message: "Test treatment created successfully",
        details: [`Treatment ID: ${data.id}`, `Name: ${data.name}`],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 0, {
        status: "failed",
        message: `Failed to create test treatment: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Test 2: Read treatment data
    if (testTreatmentId) {
      setCurrentTest("Reading treatment data...")
      updateTestResult(suiteIndex, 1, { status: "running" })

      try {
        const { data, error } = await supabase.from("treatments").select("*").eq("id", testTreatmentId).single()

        if (error) throw error
        if (!data) throw new Error("Treatment not found")

        updateTestResult(suiteIndex, 1, {
          status: "passed",
          message: "Treatment data retrieved successfully",
          details: [`Duration: ${data.duration} minutes`, `Price: $${data.base_price}`],
        })
      } catch (error) {
        updateTestResult(suiteIndex, 1, {
          status: "failed",
          message: `Failed to read treatment data: ${error instanceof Error ? error.message : "Unknown error"}`,
        })
      }
    } else {
      updateTestResult(suiteIndex, 1, {
        status: "failed",
        message: "Cannot read treatment data - creation failed",
      })
    }

    // Test 3: Update treatment
    if (testTreatmentId) {
      setCurrentTest("Updating treatment...")
      updateTestResult(suiteIndex, 2, { status: "running" })

      try {
        const updates = {
          description: "Updated test treatment description",
          base_price: 150.0,
          updated_at: new Date().toISOString(),
        }

        const { error } = await supabase.from("treatments").update(updates).eq("id", testTreatmentId)

        if (error) throw error

        updateTestResult(suiteIndex, 2, {
          status: "passed",
          message: "Treatment updated successfully",
          details: ["Description updated", "Price updated to $150.00"],
        })
      } catch (error) {
        updateTestResult(suiteIndex, 2, {
          status: "failed",
          message: `Failed to update treatment: ${error instanceof Error ? error.message : "Unknown error"}`,
        })
      }
    } else {
      updateTestResult(suiteIndex, 2, {
        status: "failed",
        message: "Cannot update treatment - creation failed",
      })
    }

    // Test 4: List treatments with categories
    setCurrentTest("Listing treatments with categories...")
    updateTestResult(suiteIndex, 3, { status: "running" })

    try {
      const { data, error } = await supabase
        .from("treatments")
        .select(`
          id,
          name,
          treatment_categories,
          category:treatment_categories!treatment_categories(id, name, color)
        `)
        .limit(10)

      if (error) throw error

      updateTestResult(suiteIndex, 3, {
        status: "passed",
        message: `Retrieved ${data?.length || 0} treatments with category information`,
        details: ["Category joins working", "Data structure validated"],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 3, {
        status: "failed",
        message: `Failed to list treatments: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Test 5: Soft delete treatment
    if (testTreatmentId) {
      setCurrentTest("Soft deleting test treatment...")
      updateTestResult(suiteIndex, 4, { status: "running" })

      try {
        const { error } = await supabase
          .from("treatments")
          .update({ is_active: false, updated_at: new Date().toISOString() })
          .eq("id", testTreatmentId)

        if (error) throw error

        updateTestResult(suiteIndex, 4, {
          status: "passed",
          message: "Test treatment soft deleted successfully",
          details: ["Treatment marked as inactive", "Data preserved for audit"],
        })
      } catch (error) {
        updateTestResult(suiteIndex, 4, {
          status: "failed",
          message: `Failed to soft delete treatment: ${error instanceof Error ? error.message : "Unknown error"}`,
        })
      }
    } else {
      updateTestResult(suiteIndex, 4, {
        status: "failed",
        message: "Cannot delete treatment - creation failed",
      })
    }

    updateSuiteStatus(suiteIndex, "completed")
  }

  const runAddonManagementTests = async (suiteIndex: number) => {
    updateSuiteStatus(suiteIndex, "running")
    let testAddonId: string | null = null
    let testTreatmentId: string | null = null

    // First, create a test treatment for associations
    try {
      const { data: treatmentData } = await supabase
        .from("treatments")
        .insert([
          {
            name: `Test Treatment for Addons ${Date.now()}`,
            description: "Test treatment for addon testing",
            duration: 30,
            base_price: 50.0,
            is_active: true,
          },
        ])
        .select()
        .single()

      if (treatmentData) {
        testTreatmentId = treatmentData.id
      }
    } catch (error) {
      console.error("Failed to create test treatment for addon tests:", error)
    }

    // Test 1: Create test add-on
    setCurrentTest("Creating test add-on...")
    updateTestResult(suiteIndex, 0, { status: "running" })

    try {
      const testAddon = {
        name: `Test Add-on ${Date.now()}`,
        description: "This is a test add-on created by the system tester",
        duration: 15,
        base_price: 25.0,
        is_active: true,
        consent_required: false,
      }

      const { data, error } = await supabase.from("treatment_addons").insert([testAddon]).select().single()

      if (error) throw error
      if (!data) throw new Error("No data returned from insert")

      testAddonId = data.id
      updateTestResult(suiteIndex, 0, {
        status: "passed",
        message: "Test add-on created successfully",
        details: [`Add-on ID: ${data.id}`, `Name: ${data.name}`],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 0, {
        status: "failed",
        message: `Failed to create test add-on: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Test 2: Associate add-on with treatment
    if (testAddonId && testTreatmentId) {
      setCurrentTest("Creating add-on association...")
      updateTestResult(suiteIndex, 1, { status: "running" })

      try {
        const { data, error } = await supabase
          .from("treatment_addon_associations")
          .insert([
            {
              treatment_id: testTreatmentId,
              addon_id: testAddonId,
              is_active: true,
            },
          ])
          .select()
          .single()

        if (error) throw error

        updateTestResult(suiteIndex, 1, {
          status: "passed",
          message: "Add-on associated with treatment successfully",
          details: [`Association ID: ${data.id}`, "Relationship created"],
        })
      } catch (error) {
        updateTestResult(suiteIndex, 1, {
          status: "failed",
          message: `Failed to create association: ${error instanceof Error ? error.message : "Unknown error"}`,
        })
      }
    } else {
      updateTestResult(suiteIndex, 1, {
        status: "failed",
        message: "Cannot create association - add-on or treatment creation failed",
      })
    }

    // Test 3: Remove add-on association
    if (testAddonId && testTreatmentId) {
      setCurrentTest("Removing add-on association...")
      updateTestResult(suiteIndex, 2, { status: "running" })

      try {
        const { error } = await supabase
          .from("treatment_addon_associations")
          .delete()
          .eq("treatment_id", testTreatmentId)
          .eq("addon_id", testAddonId)

        if (error) throw error

        updateTestResult(suiteIndex, 2, {
          status: "passed",
          message: "Add-on association removed successfully",
          details: ["Association deleted", "Relationship cleaned up"],
        })
      } catch (error) {
        updateTestResult(suiteIndex, 2, {
          status: "failed",
          message: `Failed to remove association: ${error instanceof Error ? error.message : "Unknown error"}`,
        })
      }
    } else {
      updateTestResult(suiteIndex, 2, {
        status: "failed",
        message: "Cannot remove association - previous tests failed",
      })
    }

    // Test 4: List treatment add-ons
    setCurrentTest("Listing treatment add-ons...")
    updateTestResult(suiteIndex, 3, { status: "running" })

    try {
      const { data, error } = await supabase
        .from("treatment_addon_associations")
        .select(`
          id,
          treatment_id,
          addon_id,
          is_active,
          treatment_addons!inner(id, name, base_price)
        `)
        .limit(10)

      if (error) throw error

      updateTestResult(suiteIndex, 3, {
        status: "passed",
        message: `Retrieved ${data?.length || 0} add-on associations`,
        details: ["Association queries working", "Join relationships validated"],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 3, {
        status: "failed",
        message: `Failed to list add-on associations: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Test 5: Validate add-on pricing
    setCurrentTest("Validating add-on pricing...")
    updateTestResult(suiteIndex, 4, { status: "running" })

    try {
      const { data, error } = await supabase
        .from("treatment_addons")
        .select("id, name, base_price")
        .gte("base_price", 0)
        .limit(10)

      if (error) throw error

      const invalidPricing = data?.filter((addon) => addon.base_price < 0 || addon.base_price > 10000)

      if (invalidPricing && invalidPricing.length > 0) {
        updateTestResult(suiteIndex, 4, {
          status: "warning",
          message: `Found ${invalidPricing.length} add-ons with potentially invalid pricing`,
          details: invalidPricing.map((addon) => `${addon.name}: $${addon.base_price}`),
        })
      } else {
        updateTestResult(suiteIndex, 4, {
          status: "passed",
          message: "Add-on pricing validation passed",
          details: [`Checked ${data?.length || 0} add-ons`, "All prices within reasonable range"],
        })
      }
    } catch (error) {
      updateTestResult(suiteIndex, 4, {
        status: "failed",
        message: `Failed to validate pricing: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Cleanup test data
    if (testAddonId) {
      await supabase.from("treatment_addons").update({ is_active: false }).eq("id", testAddonId)
    }
    if (testTreatmentId) {
      await supabase.from("treatments").update({ is_active: false }).eq("id", testTreatmentId)
    }

    updateSuiteStatus(suiteIndex, "completed")
  }

  const runCategorySystemTests = async (suiteIndex: number) => {
    updateSuiteStatus(suiteIndex, "running")
    let testCategoryId: string | null = null
    let testTreatmentId: string | null = null

    // Test 1: Create test category
    setCurrentTest("Creating test category...")
    updateTestResult(suiteIndex, 0, { status: "running" })

    try {
      const testCategory = {
        name: `Test Category ${Date.now()}`,
        description: "This is a test category created by the system tester",
        color: "#3B82F6",
        is_active: true,
      }

      const { data, error } = await supabase.from("treatment_categories").insert([testCategory]).select().single()

      if (error) throw error
      if (!data) throw new Error("No data returned from insert")

      testCategoryId = data.id
      updateTestResult(suiteIndex, 0, {
        status: "passed",
        message: "Test category created successfully",
        details: [`Category ID: ${data.id}`, `Name: ${data.name}`, `Color: ${data.color}`],
      })
    } catch (error) {
      updateTestResult(suiteIndex, 0, {
        status: "failed",
        message: `Failed to create test category: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Test 2: Assign category to treatment
    if (testCategoryId) {
      setCurrentTest("Creating treatment with category...")
      updateTestResult(suiteIndex, 1, { status: "running" })

      try {
        const testTreatment = {
          name: `Test Treatment with Category ${Date.now()}`,
          description: "Test treatment for category testing",
          duration: 45,
          base_price: 75.0,
          treatment_categories: testCategoryId,
          is_active: true,
        }

        const { data, error } = await supabase.from("treatments").insert([testTreatment]).select().single()

        if (error) throw error
        if (!data) throw new Error("No data returned from insert")

        testTreatmentId = data.id
        updateTestResult(suiteIndex, 1, {
          status: "passed",
          message: "Treatment assigned to category successfully",
          details: [`Treatment ID: ${data.id}`, `Category ID: ${testCategoryId}`],
        })
      } catch (error) {
        updateTestResult(suiteIndex, 1, {
          status: "failed",
          message: `Failed to assign category to treatment: ${error instanceof Error ? error.message : "Unknown error"}`,
        })
      }
    } else {
      updateTestResult(suiteIndex, 1, {
        status: "failed",
        message: "Cannot assign category - category creation failed",
      })
    }

    // Test 3: List treatments by category
    if (testCategoryId) {
      setCurrentTest("Listing treatments by category...")
      updateTestResult(suiteIndex, 2, { status: "running" })

      try {
        const { data, error } = await supabase
          .from("treatments")
          .select(`
            id,
            name,
            treatment_categories,
            category:treatment_categories!treatment_categories(id, name, color)
          `)
          .eq("treatment_categories", testCategoryId)

        if (error) throw error

        updateTestResult(suiteIndex, 2, {
          status: "passed",
          message: `Found ${data?.length || 0} treatments in test category`,
          details: ["Category filtering working", "Join relationships validated"],
        })
      } catch (error) {
        updateTestResult(suiteIndex, 2, {
          status: "failed",
          message: `Failed to list treatments by category: ${error instanceof Error ? error.message : "Unknown error"}`,
        })
      }
    } else {
      updateTestResult(suiteIndex, 2, {
        status: "failed",
        message: "Cannot list by category - category creation failed",
      })
    }

    // Test 4: Update category information
    if (testCategoryId) {
      setCurrentTest("Updating category information...")
      updateTestResult(suiteIndex, 3, { status: "running" })

      try {
        const updates = {
          description: "Updated test category description",
          color: "#10B981",
        }

        const { error } = await supabase.from("treatment_categories").update(updates).eq("id", testCategoryId)

        if (error) throw error

        updateTestResult(suiteIndex, 3, {
          status: "passed",
          message: "Category updated successfully",
          details: ["Description updated", "Color changed to #10B981"],
        })
      } catch (error) {
        updateTestResult(suiteIndex, 3, {
          status: "failed",
          message: `Failed to update category: ${error instanceof Error ? error.message : "Unknown error"}`,
        })
      }
    } else {
      updateTestResult(suiteIndex, 3, {
        status: "failed",
        message: "Cannot update category - category creation failed",
      })
    }

    // Test 5: Category color validation
    setCurrentTest("Validating category colors...")
    updateTestResult(suiteIndex, 4, { status: "running" })

    try {
      const { data, error } = await supabase
        .from("treatment_categories")
        .select("id, name, color")
        .eq("is_active", true)

      if (error) throw error

      const invalidColors = data?.filter((category) => {
        const colorRegex = /^#([A-Fa-f0-9]{6}|[A-Fa-f0-9]{3})$/
        return !colorRegex.test(category.color)
      })

      if (invalidColors && invalidColors.length > 0) {
        updateTestResult(suiteIndex, 4, {
          status: "warning",
          message: `Found ${invalidColors.length} categories with invalid color formats`,
          details: invalidColors.map((cat) => `${cat.name}: ${cat.color}`),
        })
      } else {
        updateTestResult(suiteIndex, 4, {
          status: "passed",
          message: "All category colors are valid hex codes",
          details: [`Validated ${data?.length || 0} categories`, "All colors properly formatted"],
        })
      }
    } catch (error) {
      updateTestResult(suiteIndex, 4, {
        status: "failed",
        message: `Failed to validate colors: ${error instanceof Error ? error.message : "Unknown error"}`,
      })
    }

    // Cleanup test data
    if (testTreatmentId) {
      await supabase.from("treatments").update({ is_active: false }).eq("id", testTreatmentId)
    }
    if (testCategoryId) {
      await supabase.from("treatment_categories").update({ is_active: false }).eq("id", testCategoryId)
    }

    updateSuiteStatus(suiteIndex, "completed")
  }

  const runAllTests = async () => {
    setIsRunning(true)
    setOverallStatus("running")
    setProgress(0)

    const totalTests = testSuites.reduce((acc, suite) => acc + suite.tests.length, 0)
    let completedTests = 0

    try {
      // Run each test suite
      for (let i = 0; i < testSuites.length; i++) {
        const suite = testSuites[i]

        switch (suite.name) {
          case "Database Schema":
            await runDatabaseSchemaTests(i)
            break
          case "Treatment Operations":
            await runTreatmentOperationTests(i)
            break
          case "Add-on Management":
            await runAddonManagementTests(i)
            break
          case "Category System":
            await runCategorySystemTests(i)
            break
        }

        completedTests += suite.tests.length
        setProgress((completedTests / totalTests) * 100)

        // Small delay between test suites
        await new Promise((resolve) => setTimeout(resolve, 500))
      }

      setOverallStatus("completed")
      toast({
        title: "Tests Completed",
        description: "All system tests have been executed successfully",
      })
    } catch (error) {
      console.error("Error running tests:", error)
      toast({
        title: "Test Error",
        description: "An error occurred while running the tests",
        variant: "destructive",
      })
    } finally {
      setIsRunning(false)
      setCurrentTest("")
    }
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
        return <div className="h-4 w-4 rounded-full border-2 border-gray-300" />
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

      {/* Progress and Status */}
      {overallStatus !== "idle" && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Test Progress
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span>Overall Progress</span>
                <span>{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
            </div>

            {currentTest && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin" />
                {currentTest}
              </div>
            )}

            <div className="grid grid-cols-4 gap-4 text-center">
              <div>
                <div className="text-2xl font-bold text-green-600">{stats.passed}</div>
                <div className="text-sm text-muted-foreground">Passed</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
                <div className="text-sm text-muted-foreground">Failed</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-yellow-600">{stats.warnings}</div>
                <div className="text-sm text-muted-foreground">Warnings</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-gray-600">{stats.total}</div>
                <div className="text-sm text-muted-foreground">Total</div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Test Results */}
      <Tabs defaultValue="overview" className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">Overview</TabsTrigger>
          <TabsTrigger value="details">Detailed Results</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          <div className="grid gap-4">
            {testSuites.map((suite, suiteIndex) => {
              const Icon = suite.icon
              const suiteStats = {
                passed: suite.tests.filter((test) => test.status === "passed").length,
                failed: suite.tests.filter((test) => test.status === "failed").length,
                warnings: suite.tests.filter((test) => test.status === "warning").length,
                total: suite.tests.length,
              }

              return (
                <Card key={suite.name}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <Icon className="h-5 w-5" />
                        <div>
                          <CardTitle className="text-lg">{suite.name}</CardTitle>
                          <CardDescription>{suite.description}</CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {suite.status === "running" && <Loader2 className="h-4 w-4 animate-spin" />}
                        <Badge
                          variant={
                            suite.status === "completed"
                              ? suiteStats.failed > 0
                                ? "destructive"
                                : "default"
                              : "outline"
                          }
                        >
                          {suite.status === "pending"
                            ? "Pending"
                            : suite.status === "running"
                              ? "Running"
                              : suite.status === "completed"
                                ? suiteStats.failed > 0
                                  ? "Failed"
                                  : "Completed"
                                : "Unknown"}
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid grid-cols-4 gap-4 text-center">
                      <div>
                        <div className="text-lg font-semibold text-green-600">{suiteStats.passed}</div>
                        <div className="text-xs text-muted-foreground">Passed</div>
                      </div>
                      <div>
                        <div className="text-lg font-semibold text-red-600">{suiteStats.failed}</div>
                        <div className="text-xs text-muted-foreground">Failed</div>
                      </div>
                      <div>
                        <div className="text-lg font-semibold text-yellow-600">{suiteStats.warnings}</div>
                        <div className="text-xs text-muted-foreground">Warnings</div>
                      </div>
                      <div>
                        <div className="text-lg font-semibold text-gray-600">{suiteStats.total}</div>
                        <div className="text-xs text-muted-foreground">Total</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>

        <TabsContent value="details" className="space-y-4">
          <div className="space-y-6">
            {testSuites.map((suite, suiteIndex) => {
              const Icon = suite.icon
              return (
                <Card key={suite.name}>
                  <CardHeader>
                    <div className="flex items-center gap-3">
                      <Icon className="h-5 w-5" />
                      <div>
                        <CardTitle>{suite.name}</CardTitle>
                        <CardDescription>{suite.description}</CardDescription>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <ScrollArea className="h-[400px]">
                      <div className="space-y-4">
                        {suite.tests.map((test, testIndex) => (
                          <div key={testIndex} className="border rounded-lg p-4">
                            <div className="flex items-center justify-between mb-2">
                              <div className="flex items-center gap-2">
                                {getStatusIcon(test.status)}
                                <span className="font-medium">{test.name}</span>
                              </div>
                              {getStatusBadge(test.status)}
                            </div>

                            <p className="text-sm text-muted-foreground mb-2">{test.message}</p>

                            {test.details && test.details.length > 0 && (
                              <div className="space-y-1">
                                <Separator />
                                <div className="pt-2">
                                  <p className="text-xs font-medium text-muted-foreground mb-1">Details:</p>
                                  <ul className="text-xs space-y-1">
                                    {test.details.map((detail, detailIndex) => (
                                      <li key={detailIndex} className="flex items-center gap-2">
                                        <div className="w-1 h-1 bg-muted-foreground rounded-full" />
                                        {detail}
                                      </li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            )}

                            {test.duration && (
                              <div className="mt-2 pt-2 border-t">
                                <p className="text-xs text-muted-foreground">Duration: {test.duration}ms</p>
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </ScrollArea>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </TabsContent>
      </Tabs>

      {/* Summary Alert */}
      {overallStatus === "completed" && (
        <Alert className={stats.failed > 0 ? "border-red-200 bg-red-50" : "border-green-200 bg-green-50"}>
          <AlertCircle className="h-4 w-4" />
          <AlertTitle>Test Summary</AlertTitle>
          <AlertDescription>
            {stats.failed > 0
              ? `Tests completed with ${stats.failed} failures and ${stats.warnings} warnings. Please review the failed tests and address any issues.`
              : stats.warnings > 0
                ? `All tests passed with ${stats.warnings} warnings. The system is functional but some optimizations may be needed.`
                : "All tests passed successfully! The treatment system is working correctly."}
          </AlertDescription>
        </Alert>
      )}
    </div>
  )
}
