'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { ScrollArea } from '@/components/ui/scroll-area'
import { CheckCircle, AlertCircle, Database, Sparkles, Package, TrendingUp, Users, Clock, DollarSign, Star, Zap } from 'lucide-react'
import ComprehensiveTreatmentManagement from '@/components/comprehensive-treatment-management'

interface SystemStatus {
  treatments: {
    status: 'success' | 'error' | 'loading'
    count: number
    source: string
    error?: string
  }
  addons: {
    status: 'success' | 'error' | 'loading'
    count: number
    source: string
    error?: string
  }
  categories: {
    status: 'success' | 'error' | 'loading'
    count: number
    source: string
    error?: string
  }
  associations: {
    status: 'success' | 'error' | 'loading'
    count: number
    source: string
    error?: string
  }
}

export default function ComprehensiveTreatmentTest() {
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    treatments: { status: 'loading', count: 0, source: '' },
    addons: { status: 'loading', count: 0, source: '' },
    categories: { status: 'loading', count: 0, source: '' },
    associations: { status: 'loading', count: 0, source: '' }
  })
  const [testResults, setTestResults] = useState<any[]>([])

  useEffect(() => {
    runSystemTests()
  }, [])

  const runSystemTests = async () => {
    const results: any[] = []

    // Test treatments API
    try {
      const treatmentsResponse = await fetch('/api/treatments')
      const treatmentsData = await treatmentsResponse.json()
      
      setSystemStatus(prev => ({
        ...prev,
        treatments: {
          status: treatmentsData.success ? 'success' : 'error',
          count: treatmentsData.treatments?.length || 0,
          source: treatmentsData.source || 'unknown',
          error: treatmentsData.error
        }
      }))

      results.push({
        test: 'Treatments API',
        status: treatmentsData.success ? 'pass' : 'fail',
        details: `Loaded ${treatmentsData.treatments?.length || 0} treatments from ${treatmentsData.source}`,
        data: treatmentsData
      })
    } catch (error) {
      setSystemStatus(prev => ({
        ...prev,
        treatments: { status: 'error', count: 0, source: 'error', error: String(error) }
      }))
      results.push({
        test: 'Treatments API',
        status: 'fail',
        details: `Error: ${error}`,
        data: null
      })
    }

    // Test addons API
    try {
      const addonsResponse = await fetch('/api/treatment-addons')
      const addonsData = await addonsResponse.json()
      
      setSystemStatus(prev => ({
        ...prev,
        addons: {
          status: addonsData.success ? 'success' : 'error',
          count: addonsData.addons?.length || 0,
          source: addonsData.source || 'unknown',
          error: addonsData.error
        }
      }))

      results.push({
        test: 'Treatment Addons API',
        status: addonsData.success ? 'pass' : 'fail',
        details: `Loaded ${addonsData.addons?.length || 0} addons from ${addonsData.source}`,
        data: addonsData
      })
    } catch (error) {
      setSystemStatus(prev => ({
        ...prev,
        addons: { status: 'error', count: 0, source: 'error', error: String(error) }
      }))
      results.push({
        test: 'Treatment Addons API',
        status: 'fail',
        details: `Error: ${error}`,
        data: null
      })
    }

    // Test categories API
    try {
      const categoriesResponse = await fetch('/api/treatments?action=categories')
      const categoriesData = await categoriesResponse.json()
      
      setSystemStatus(prev => ({
        ...prev,
        categories: {
          status: categoriesData.success ? 'success' : 'error',
          count: categoriesData.categories?.length || 0,
          source: categoriesData.source || 'unknown',
          error: categoriesData.error
        }
      }))

      results.push({
        test: 'Treatment Categories API',
        status: categoriesData.success ? 'pass' : 'fail',
        details: `Loaded ${categoriesData.categories?.length || 0} categories from ${categoriesData.source}`,
        data: categoriesData
      })
    } catch (error) {
      setSystemStatus(prev => ({
        ...prev,
        categories: { status: 'error', count: 0, source: 'error', error: String(error) }
      }))
      results.push({
        test: 'Treatment Categories API',
        status: 'fail',
        details: `Error: ${error}`,
        data: null
      })
    }

    // Test stats APIs
    try {
      const treatmentStatsResponse = await fetch('/api/treatments?action=stats')
      const treatmentStatsData = await treatmentStatsResponse.json()
      
      results.push({
        test: 'Treatment Stats API',
        status: treatmentStatsData.success ? 'pass' : 'fail',
        details: `Stats loaded successfully`,
        data: treatmentStatsData
      })
    } catch (error) {
      results.push({
        test: 'Treatment Stats API',
        status: 'fail',
        details: `Error: ${error}`,
        data: null
      })
    }

    try {
      const addonStatsResponse = await fetch('/api/treatment-addons?action=stats')
      const addonStatsData = await addonStatsResponse.json()
      
      results.push({
        test: 'Addon Stats API',
        status: addonStatsData.success ? 'pass' : 'fail',
        details: `Stats loaded successfully`,
        data: addonStatsData
      })
    } catch (error) {
      results.push({
        test: 'Addon Stats API',
        status: 'fail',
        details: `Error: ${error}`,
        data: null
      })
    }

    setTestResults(results)
  }

  const getStatusIcon = (status: 'success' | 'error' | 'loading') => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'error':
        return <AlertCircle className="h-5 w-5 text-red-500" />
      case 'loading':
        return <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
    }
  }

  const getSourceBadge = (source: string) => {
    const variants: Record<string, any> = {
      'database': 'default',
      'supabase_database': 'default',
      'mock_data_fallback': 'secondary',
      'error': 'destructive'
    }
    
    return (
      <Badge variant={variants[source] || 'outline'}>
        {source.replace('_', ' ').toUpperCase()}
      </Badge>
    )
  }

  const passedTests = testResults.filter(test => test.status === 'pass').length
  const totalTests = testResults.length

  return (
    <div className="container mx-auto p-6 space-y-6">
      {/* Header */}
      <div className="text-center space-y-2">
        <h1 className="text-4xl font-bold">Comprehensive Treatment System Test</h1>
        <p className="text-muted-foreground text-lg">
          Complete testing and management interface for the spa treatment system
        </p>
      </div>

      {/* System Status Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Database className="h-5 w-5" />
            System Status Overview
          </CardTitle>
          <CardDescription>
            Real-time status of all treatment system components
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <div className="font-medium">Treatments</div>
                <div className="text-2xl font-bold">{systemStatus.treatments.count}</div>
                {getSourceBadge(systemStatus.treatments.source)}
              </div>
              {getStatusIcon(systemStatus.treatments.status)}
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <div className="font-medium">Addons</div>
                <div className="text-2xl font-bold">{systemStatus.addons.count}</div>
                {getSourceBadge(systemStatus.addons.source)}
              </div>
              {getStatusIcon(systemStatus.addons.status)}
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <div className="font-medium">Categories</div>
                <div className="text-2xl font-bold">{systemStatus.categories.count}</div>
                {getSourceBadge(systemStatus.categories.source)}
              </div>
              {getStatusIcon(systemStatus.categories.status)}
            </div>

            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <div className="font-medium">Test Results</div>
                <div className="text-2xl font-bold">{passedTests}/{totalTests}</div>
                <Badge variant={passedTests === totalTests ? 'default' : 'secondary'}>
                  {passedTests === totalTests ? 'ALL PASS' : 'SOME FAIL'}
                </Badge>
              </div>
              {passedTests === totalTests ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <AlertCircle className="h-5 w-5 text-amber-500" />
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Main Content */}
      <Tabs defaultValue="management" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="management">Treatment Management</TabsTrigger>
          <TabsTrigger value="tests">System Tests</TabsTrigger>
          <TabsTrigger value="data">Raw Data</TabsTrigger>
        </TabsList>

        {/* Management Interface */}
        <TabsContent value="management">
          <ComprehensiveTreatmentManagement />
        </TabsContent>

        {/* Test Results */}
        <TabsContent value="tests">
          <Card>
            <CardHeader>
              <CardTitle>System Test Results</CardTitle>
              <CardDescription>
                Detailed results from all system component tests
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {testResults.map((test, index) => (
                  <div key={index} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="font-medium">{test.test}</div>
                      <Badge variant={test.status === 'pass' ? 'default' : 'destructive'}>
                        {test.status.toUpperCase()}
                      </Badge>
                    </div>
                    <div className="text-sm text-muted-foreground mb-2">
                      {test.details}
                    </div>
                    {test.data && (
                      <details className="text-xs">
                        <summary className="cursor-pointer text-muted-foreground hover:text-foreground">
                          View raw response data
                        </summary>
                        <pre className="mt-2 p-2 bg-muted rounded text-xs overflow-auto">
                          {JSON.stringify(test.data, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Raw Data */}
        <TabsContent value="data">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <Card>
              <CardHeader>
                <CardTitle>System Errors</CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[400px]">
                  {Object.entries(systemStatus).map(([key, status]) => (
                    status.error && (
                      <Alert key={key} className="mb-4">
                        <AlertCircle className="h-4 w-4" />
                        <AlertDescription>
                          <strong>{key.toUpperCase()}:</strong> {status.error}
                        </AlertDescription>
                      </Alert>
                    )
                  ))}
                  {!Object.values(systemStatus).some(status => status.error) && (
                    <div className="text-center text-muted-foreground py-8">
                      <CheckCircle className="h-8 w-8 mx-auto mb-2 text-green-500" />
                      No system errors detected
                    </div>
                  )}
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Data Sources</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(systemStatus).map(([key, status]) => (
                    <div key={key} className="flex items-center justify-between p-3 border rounded">
                      <div>
                        <div className="font-medium capitalize">{key}</div>
                        <div className="text-sm text-muted-foreground">
                          {status.count} items loaded
                        </div>
                      </div>
                      {getSourceBadge(status.source)}
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Quick Actions */}
      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
          <CardDescription>
            Common administrative tasks and system operations
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex flex-wrap gap-2">
            <Button onClick={runSystemTests}>
              <Zap className="h-4 w-4 mr-2" />
              Re-run Tests
            </Button>
            <Button variant="outline">
              <Sparkles className="h-4 w-4 mr-2" />
              Add Sample Data
            </Button>
            <Button variant="outline">
              <Package className="h-4 w-4 mr-2" />
              Export Data
            </Button>
            <Button variant="outline">
              <TrendingUp className="h-4 w-4 mr-2" />
              View Analytics
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
