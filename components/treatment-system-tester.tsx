"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { ScrollArea } from "@/components/ui/scroll-area"
import {
  CheckCircle,
  XCircle,
  AlertCircle,
  DollarSign,
  Clock,
  Users,
  Package,
  TrendingUp,
  Activity,
} from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import {
  getTreatments,
  getTreatmentAddons,
  associateAddonWithTreatment,
  removeAddonFromTreatment,
  type Treatment,
  type TreatmentAddon,
} from "@/lib/treatments"
import { getCategories, type TreatmentCategory } from "@/lib/categories"

interface TestResult {
  name: string
  status: "pass" | "fail" | "warning"
  message: string
  details?: any
}

interface SystemStats {
  totalTreatments: number
  totalAddons: number
  totalCategories: number
  totalAssociations: number
  averageAddonPrice: number
  averageTreatmentPrice: number
  mostExpensiveTreatment: Treatment | null
  mostPopularAddon: TreatmentAddon | null
}

export function TreatmentSystemTester() {
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [systemStats, setSystemStats] = useState<SystemStats | null>(null)
  const [loading, setLoading] = useState(false)
  const [activeTab, setActiveTab] = useState("overview")
  const { toast } = useToast()

  useEffect(() => {
    loadSystemData()
  }, [])

  const loadSystemData = async () => {
    try {
      setLoading(true)
      const [treatmentsData, addonsData, categoriesData] = await Promise.all([
        getTreatments({ isActive: true }),
        getTreatmentAddons({ isActive: true }),
        getCategories(true),
      ])

      setTreatments(treatmentsData)
      setAddons(addonsData)
      setCategories(categoriesData)

      // Calculate system stats
      const stats = calculateSystemStats(treatmentsData, addonsData, categoriesData)
      setSystemStats(stats)

      // Run comprehensive tests
      const results = await runSystemTests(treatmentsData, addonsData, categoriesData)
      setTestResults(results)
    } catch (error) {
      console.error("Error loading system data:", error)
      toast({
        title: "Error",
        description: "Failed to load system data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const calculateSystemStats = (
    treatments: Treatment[],
    addons: TreatmentAddon[],
    categories: TreatmentCategory[],
  ): SystemStats => {
    const totalAssociations = treatments.reduce((sum, treatment) => sum + (treatment.addons?.length || 0), 0)

    const averageAddonPrice =
      addons.length > 0 ? addons.reduce((sum, addon) => sum + addon.base_price, 0) / addons.length : 0

    const averageTreatmentPrice =
      treatments.length > 0
        ? treatments.reduce((sum, treatment) => sum + treatment.base_price, 0) / treatments.length
        : 0

    const mostExpensiveTreatment = treatments.reduce(
      (max, treatment) => (treatment.base_price > (max?.base_price || 0) ? treatment : max),
      null as Treatment | null,
    )

    // Find most popular addon (most associations)
    const addonPopularity = new Map<string, number>()
    treatments.forEach((treatment) => {
      treatment.addons?.forEach((addon) => {
        addonPopularity.set(addon.id, (addonPopularity.get(addon.id) || 0) + 1)
      })
    })

    const mostPopularAddonId = Array.from(addonPopularity.entries()).sort(([, a], [, b]) => b - a)[0]?.[0]
    const mostPopularAddon = mostPopularAddonId ? addons.find((addon) => addon.id === mostPopularAddonId) || null : null

    return {
      totalTreatments: treatments.length,
      totalAddons: addons.length,
      totalCategories: categories.length,
      totalAssociations,
      averageAddonPrice,
      averageTreatmentPrice,
      mostExpensiveTreatment,
      mostPopularAddon,
    }
  }

  const runSystemTests = async (
    treatments: Treatment[],
    addons: TreatmentAddon[],
    categories: TreatmentCategory[],
  ): Promise<TestResult[]> => {
    const results: TestResult[] = []

    // Test 1: Data Loading
    results.push({
      name: "Data Loading",
      status: treatments.length > 0 && addons.length > 0 && categories.length > 0 ? "pass" : "fail",
      message: `Loaded ${treatments.length} treatments, ${addons.length} addons, ${categories.length} categories`,
    })

    // Test 2: Pricing Validation
    const zeroPrice = [...treatments, ...addons].filter((item) => item.base_price === 0)
    results.push({
      name: "Pricing Validation",
      status: zeroPrice.length === 0 ? "pass" : "warning",
      message: zeroPrice.length === 0 ? "All items have valid pricing" : `${zeroPrice.length} items have zero pricing`,
      details: zeroPrice.map((item) => item.name),
    })

    // Test 3: Addon Associations
    const treatmentsWithAddons = treatments.filter((t) => t.addons && t.addons.length > 0)
    results.push({
      name: "Addon Associations",
      status: treatmentsWithAddons.length > 0 ? "pass" : "warning",
      message: `${treatmentsWithAddons.length}/${treatments.length} treatments have addon associations`,
    })

    // Test 4: Category Coverage
    const categorizedTreatments = treatments.filter((t) => t.treatment_categories)
    results.push({
      name: "Category Coverage",
      status: categorizedTreatments.length === treatments.length ? "pass" : "warning",
      message: `${categorizedTreatments.length}/${treatments.length} treatments are categorized`,
    })

    // Test 5: Duration Validation
    const invalidDuration = treatments.filter((t) => t.duration <= 0)
    results.push({
      name: "Duration Validation",
      status: invalidDuration.length === 0 ? "pass" : "fail",
      message:
        invalidDuration.length === 0
          ? "All treatments have valid durations"
          : `${invalidDuration.length} treatments have invalid durations`,
    })

    // Test 6: Association Functionality (if we have data)
    if (treatments.length > 0 && addons.length > 0) {
      try {
        // Test association/removal with first available treatment and addon
        const testTreatment = treatments[0]
        const testAddon = addons.find((addon) => !testTreatment.addons?.some((ta) => ta.id === addon.id))

        if (testAddon) {
          await associateAddonWithTreatment(testTreatment.id, testAddon.id)
          await removeAddonFromTreatment(testTreatment.id, testAddon.id)

          results.push({
            name: "Association Functionality",
            status: "pass",
            message: "Addon association/removal working correctly",
          })
        } else {
          results.push({
            name: "Association Functionality",
            status: "warning",
            message: "Could not test - no available addons for testing",
          })
        }
      } catch (error) {
        results.push({
          name: "Association Functionality",
          status: "fail",
          message: `Association test failed: ${error instanceof Error ? error.message : "Unknown error"}`,
        })
      }
    }

    return results
  }

  const runQuickTest = async () => {
    setLoading(true)
    await loadSystemData()
    toast({
      title: "System Test Complete",
      description: "All tests have been executed",
    })
  }

  const getStatusIcon = (status: "pass" | "fail" | "warning") => {
    switch (status) {
      case "pass":
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case "fail":
        return <XCircle className="h-4 w-4 text-red-500" />
      case "warning":
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
    }
  }

  const getStatusColor = (status: "pass" | "fail" | "warning") => {
    switch (status) {
      case "pass":
        return "text-green-700 bg-green-50 border-green-200"
      case "fail":
        return "text-red-700 bg-red-50 border-red-200"
      case "warning":
        return "text-yellow-700 bg-yellow-50 border-yellow-200"
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-12">
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto"></div>
            <div className="text-lg">Running system tests...</div>
          </div>
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Treatment System Tester</h2>
          <p className="text-muted-foreground">
            Comprehensive testing and validation of the treatment management system
          </p>
        </div>
        <Button onClick={runQuickTest} disabled={loading}>
          <Activity className="h-4 w-4 mr-2" />
          Run Tests
        </Button>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList>
          <TabsTrigger value="overview">System Overview</TabsTrigger>
          <TabsTrigger value="tests">Test Results</TabsTrigger>
          <TabsTrigger value="data">Data Analysis</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-4">
          {systemStats && (
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Treatments</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{systemStats.totalTreatments}</div>
                  <p className="text-xs text-muted-foreground">Avg: ${systemStats.averageTreatmentPrice.toFixed(2)}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Add-ons</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{systemStats.totalAddons}</div>
                  <p className="text-xs text-muted-foreground">Avg: ${systemStats.averageAddonPrice.toFixed(2)}</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Categories</CardTitle>
                  <Users className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{systemStats.totalCategories}</div>
                  <p className="text-xs text-muted-foreground">Active categories</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Associations</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{systemStats.totalAssociations}</div>
                  <p className="text-xs text-muted-foreground">Treatment-addon links</p>
                </CardContent>
              </Card>
            </div>
          )}

          {systemStats && (
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Most Expensive Treatment</CardTitle>
                </CardHeader>
                <CardContent>
                  {systemStats.mostExpensiveTreatment ? (
                    <div className="space-y-2">
                      <div className="font-medium">{systemStats.mostExpensiveTreatment.name}</div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {systemStats.mostExpensiveTreatment.base_price.toFixed(2)}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {systemStats.mostExpensiveTreatment.duration} min
                        </div>
                      </div>
                      {systemStats.mostExpensiveTreatment.description && (
                        <p className="text-sm text-muted-foreground">
                          {systemStats.mostExpensiveTreatment.description}
                        </p>
                      )}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No treatments found</p>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Most Popular Add-on</CardTitle>
                </CardHeader>
                <CardContent>
                  {systemStats.mostPopularAddon ? (
                    <div className="space-y-2">
                      <div className="font-medium">{systemStats.mostPopularAddon.name}</div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {systemStats.mostPopularAddon.base_price.toFixed(2)}
                        </div>
                        <div className="flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {systemStats.mostPopularAddon.duration} min
                        </div>
                      </div>
                      {systemStats.mostPopularAddon.description && (
                        <p className="text-sm text-muted-foreground">{systemStats.mostPopularAddon.description}</p>
                      )}
                    </div>
                  ) : (
                    <p className="text-muted-foreground">No add-ons found</p>
                  )}
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        <TabsContent value="tests" className="space-y-4">
          <div className="space-y-3">
            {testResults.map((result, index) => (
              <Card key={index} className={`border ${getStatusColor(result.status)}`}>
                <CardContent className="p-4">
                  <div className="flex items-start gap-3">
                    {getStatusIcon(result.status)}
                    <div className="flex-1">
                      <div className="font-medium">{result.name}</div>
                      <div className="text-sm mt-1">{result.message}</div>
                      {result.details && (
                        <div className="mt-2 text-xs">
                          <strong>Details:</strong>{" "}
                          {Array.isArray(result.details) ? result.details.join(", ") : JSON.stringify(result.details)}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {testResults.length === 0 && (
            <Card>
              <CardContent className="flex items-center justify-center py-12">
                <div className="text-center text-muted-foreground">
                  <Activity className="h-8 w-8 mx-auto mb-2 opacity-50" />
                  <p>No test results available</p>
                  <p className="text-sm">Click "Run Tests" to execute system validation</p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="data" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Treatment Distribution</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {treatments.map((treatment) => (
                      <div key={treatment.id} className="flex items-center justify-between p-2 border rounded">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium truncate">{treatment.name}</div>
                          <div className="text-sm text-muted-foreground">{treatment.addons?.length || 0} add-ons</div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">${treatment.base_price.toFixed(2)}</div>
                          <div className="text-sm text-muted-foreground">{treatment.duration}min</div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Add-on Usage</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {addons.map((addon) => {
                      const usageCount = treatments.reduce(
                        (count, treatment) => count + (treatment.addons?.some((ta) => ta.id === addon.id) ? 1 : 0),
                        0,
                      )

                      return (
                        <div key={addon.id} className="flex items-center justify-between p-2 border rounded">
                          <div className="flex-1 min-w-0">
                            <div className="font-medium truncate">{addon.name}</div>
                            <div className="text-sm text-muted-foreground">
                              Used in {usageCount} treatment{usageCount !== 1 ? "s" : ""}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-medium">${addon.base_price.toFixed(2)}</div>
                            <div className="text-sm text-muted-foreground">{addon.duration}min</div>
                          </div>
                        </div>
                      )
                    })}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}
