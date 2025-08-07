'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Separator } from '@/components/ui/separator'
import { CheckCircle, XCircle, AlertCircle, Database, Server, Globe, RefreshCw, Loader2 } from 'lucide-react'

interface SystemCheck {
  name: string
  status: 'success' | 'error' | 'warning' | 'loading'
  message: string
  details?: any
}

export default function SystemStatusPage() {
  const [checks, setChecks] = useState<SystemCheck[]>([])
  const [isLoading, setIsLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null)

  const runSystemChecks = async () => {
    setIsLoading(true)
    const newChecks: SystemCheck[] = []

    // Check 1: Environment Variables
    newChecks.push({
      name: 'Environment Variables',
      status: 'loading',
      message: 'Checking environment configuration...'
    })

    const hasSupabaseUrl = !!process.env.NEXT_PUBLIC_SUPABASE_URL
    const hasSupabaseKey = !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
    
    newChecks[0] = {
      name: 'Environment Variables',
      status: hasSupabaseUrl && hasSupabaseKey ? 'success' : 'error',
      message: hasSupabaseUrl && hasSupabaseKey 
        ? 'All required environment variables are present'
        : 'Missing required environment variables',
      details: {
        NEXT_PUBLIC_SUPABASE_URL: hasSupabaseUrl ? 'Present' : 'Missing',
        NEXT_PUBLIC_SUPABASE_ANON_KEY: hasSupabaseKey ? 'Present' : 'Missing'
      }
    }

    setChecks([...newChecks])

    // Check 2: Database Connection
    newChecks.push({
      name: 'Database Connection',
      status: 'loading',
      message: 'Testing database connectivity...'
    })
    setChecks([...newChecks])

    try {
      const dbResponse = await fetch('/api/debug/treatments')
      const dbData = await dbResponse.json()
      
      const dbTest = dbData.tests?.find((t: any) => t.name === 'Database Connection')
      
      newChecks[1] = {
        name: 'Database Connection',
        status: dbTest?.success ? 'success' : 'error',
        message: dbTest?.success 
          ? 'Database connection successful'
          : dbTest?.message || 'Database connection failed',
        details: dbTest
      }
    } catch (error) {
      newChecks[1] = {
        name: 'Database Connection',
        status: 'error',
        message: 'Failed to test database connection',
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      }
    }

    setChecks([...newChecks])

    // Check 3: API Endpoints
    newChecks.push({
      name: 'API Endpoints',
      status: 'loading',
      message: 'Testing API endpoints...'
    })
    setChecks([...newChecks])

    try {
      const apiTests = await Promise.allSettled([
        fetch('/api/locations'),
        fetch('/api/treatments'),
        fetch('/api/treatment-addons')
      ])

      const apiResults = apiTests.map((result, index) => {
        const endpoints = ['/api/locations', '/api/treatments', '/api/treatment-addons']
        return {
          endpoint: endpoints[index],
          status: result.status === 'fulfilled' ? 'success' : 'error',
          details: result.status === 'fulfilled' 
            ? `HTTP ${result.value.status}` 
            : result.reason?.message || 'Failed'
        }
      })

      const successCount = apiResults.filter(r => r.status === 'success').length
      
      newChecks[2] = {
        name: 'API Endpoints',
        status: successCount === apiResults.length ? 'success' : 
                successCount > 0 ? 'warning' : 'error',
        message: `${successCount}/${apiResults.length} API endpoints responding`,
        details: apiResults
      }
    } catch (error) {
      newChecks[2] = {
        name: 'API Endpoints',
        status: 'error',
        message: 'Failed to test API endpoints',
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      }
    }

    setChecks([...newChecks])

    // Check 4: Data Loading
    newChecks.push({
      name: 'Data Loading',
      status: 'loading',
      message: 'Testing data loading...'
    })
    setChecks([...newChecks])

    try {
      const [locationsRes, treatmentsRes, addonsRes] = await Promise.all([
        fetch('/api/locations'),
        fetch('/api/treatments'),
        fetch('/api/treatment-addons')
      ])

      const [locationsData, treatmentsData, addonsData] = await Promise.all([
        locationsRes.json(),
        treatmentsRes.json(),
        addonsRes.json()
      ])

      const dataResults = {
        locations: {
          count: locationsData.locations?.length || 0,
          source: locationsData.source || 'unknown'
        },
        treatments: {
          count: treatmentsData.treatments?.length || 0,
          source: treatmentsData.source || 'unknown'
        },
        addons: {
          count: addonsData.addons?.length || 0,
          source: addonsData.source || 'unknown'
        }
      }

      const totalRecords = dataResults.locations.count + dataResults.treatments.count + dataResults.addons.count
      const hasDatabase = [dataResults.locations.source, dataResults.treatments.source, dataResults.addons.source]
        .some(source => source === 'database')

      newChecks[3] = {
        name: 'Data Loading',
        status: totalRecords > 0 ? (hasDatabase ? 'success' : 'warning') : 'error',
        message: hasDatabase 
          ? `Loading data from database (${totalRecords} total records)`
          : totalRecords > 0 
            ? `Loading data from mock sources (${totalRecords} total records)`
            : 'No data available',
        details: dataResults
      }
    } catch (error) {
      newChecks[3] = {
        name: 'Data Loading',
        status: 'error',
        message: 'Failed to test data loading',
        details: { error: error instanceof Error ? error.message : 'Unknown error' }
      }
    }

    setChecks([...newChecks])
    setLastUpdated(new Date())
    setIsLoading(false)
  }

  useEffect(() => {
    runSystemChecks()
  }, [])

  const getStatusIcon = (status: SystemCheck['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'error':
        return <XCircle className="h-5 w-5 text-red-500" />
      case 'warning':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      case 'loading':
        return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
    }
  }

  const getStatusBadge = (status: SystemCheck['status']) => {
    const variants = {
      success: 'bg-green-100 text-green-800',
      error: 'bg-red-100 text-red-800',
      warning: 'bg-yellow-100 text-yellow-800',
      loading: 'bg-blue-100 text-blue-800'
    }

    return (
      <Badge className={variants[status]}>
        {status.toUpperCase()}
      </Badge>
    )
  }

  const overallStatus = checks.length > 0 ? (
    checks.every(c => c.status === 'success') ? 'success' :
    checks.some(c => c.status === 'error') ? 'error' : 'warning'
  ) : 'loading'

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold mb-2">System Status</h1>
            <p className="text-gray-600">Monitor system health and connectivity</p>
          </div>
          <Button 
            onClick={runSystemChecks} 
            disabled={isLoading}
            variant="outline"
          >
            {isLoading ? (
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
            ) : (
              <RefreshCw className="mr-2 h-4 w-4" />
            )}
            Refresh
          </Button>
        </div>
        
        {lastUpdated && (
          <p className="text-sm text-gray-500 mt-2">
            Last updated: {lastUpdated.toLocaleString()}
          </p>
        )}
      </div>

      {/* Overall Status */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {getStatusIcon(overallStatus)}
            Overall System Status
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-2">
            {getStatusBadge(overallStatus)}
            <span className="text-sm">
              {overallStatus === 'success' && 'All systems operational'}
              {overallStatus === 'warning' && 'Some systems running with fallbacks'}
              {overallStatus === 'error' && 'System issues detected'}
              {overallStatus === 'loading' && 'Checking system status...'}
            </span>
          </div>
        </CardContent>
      </Card>

      {/* Individual Checks */}
      <div className="space-y-4">
        {checks.map((check, index) => (
          <Card key={index}>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  {getStatusIcon(check.status)}
                  {check.name}
                </div>
                {getStatusBadge(check.status)}
              </CardTitle>
              <CardDescription>{check.message}</CardDescription>
            </CardHeader>
            {check.details && (
              <CardContent>
                <Separator className="mb-4" />
                <div className="space-y-2">
                  <h4 className="font-medium text-sm">Details:</h4>
                  <pre className="bg-gray-50 p-3 rounded text-xs overflow-auto">
                    {JSON.stringify(check.details, null, 2)}
                  </pre>
                </div>
              </CardContent>
            )}
          </Card>
        ))}
      </div>

      {/* Quick Actions */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href="/debug-treatments">Database Debug</a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/admin/treatments">Manage Treatments</a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard">Dashboard</a>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
