'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, Database, TestTube, CheckCircle, XCircle, AlertCircle } from 'lucide-react'

interface TestResult {
  name: string
  success: boolean
  message: string
  source?: string
  data?: any
  error?: any
}

interface TestResults {
  timestamp: string
  tests: TestResult[]
  summary: {
    totalTests: number
    successfulTests: number
    failedTests: number
    overallSuccess: boolean
  }
}

export default function DatabaseDebugPage() {
  const [isTestingConnection, setIsTestingConnection] = useState(false)
  const [isTestingCrud, setIsTestingCrud] = useState(false)
  const [connectionResult, setConnectionResult] = useState<any>(null)
  const [crudResults, setCrudResults] = useState<TestResults | null>(null)
  const [error, setError] = useState<string | null>(null)

  const testDatabaseConnection = async () => {
    setIsTestingConnection(true)
    setError(null)
    
    try {
      const response = await fetch('/api/debug/treatments', {
        method: 'GET'
      })
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      const data = await response.json()
      setConnectionResult(data)
      
    } catch (err) {
      console.error('Connection test failed:', err)
      setError(err instanceof Error ? err.message : 'Unknown error occurred')
    } finally {
      setIsTestingConnection(false)
    }
  }

  const testCrudOperations = async () => {
    setIsTestingCrud(true)
    setError(null)
    
    try {
      const response = await fetch('/api/debug/treatments', {
        method: 'GET'
      })
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`)
      }
      
      const data = await response.json()
      setCrudResults(data)
      
    } catch (err) {
      console.error('CRUD test failed:', err)
      setError(err instanceof Error ? err.message : 'Unknown error occurred')
    } finally {
      setIsTestingCrud(false)
    }
  }

  const getStatusIcon = (success: boolean) => {
    return success ? (
      <CheckCircle className="h-4 w-4 text-green-500" />
    ) : (
      <XCircle className="h-4 w-4 text-red-500" />
    )
  }

  const getSourceBadge = (source?: string) => {
    if (!source) return null
    
    const colors = {
      database: 'bg-green-100 text-green-800',
      mock: 'bg-yellow-100 text-yellow-800',
      error: 'bg-red-100 text-red-800'
    }
    
    return (
      <Badge className={colors[source as keyof typeof colors] || 'bg-gray-100 text-gray-800'}>
        {source.toUpperCase()}
      </Badge>
    )
  }

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2">Database Debug Tools</h1>
        <p className="text-gray-600">Test database connectivity and treatment operations</p>
      </div>

      {error && (
        <Alert className="mb-6 border-red-200 bg-red-50">
          <AlertCircle className="h-4 w-4 text-red-500" />
          <AlertDescription className="text-red-700">
            {error}
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 md:grid-cols-1 lg:grid-cols-2">
        {/* Database Connection Test */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Database className="h-5 w-5" />
              Database Connection Test
            </CardTitle>
            <CardDescription>
              Test basic database connectivity and operations
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={testDatabaseConnection}
              disabled={isTestingConnection}
              className="w-full"
            >
              {isTestingConnection ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Testing Connection...
                </>
              ) : (
                'Run Database Test'
              )}
            </Button>

            {connectionResult && (
              <div className="space-y-2">
                <h4 className="font-medium">Connection Results:</h4>
                {connectionResult.tests?.map((test: TestResult, index: number) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                    <div className="flex items-center gap-2">
                      {getStatusIcon(test.success)}
                      <span className="text-sm font-medium">{test.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      {getSourceBadge(test.source)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Treatment CRUD Test */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TestTube className="h-5 w-5" />
              Treatment CRUD Test
            </CardTitle>
            <CardDescription>
              Test Create, Read, Update, Delete operations for treatments
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={testCrudOperations}
              disabled={isTestingCrud}
              className="w-full"
            >
              {isTestingCrud ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Running CRUD Tests...
                </>
              ) : (
                'Run CRUD Test'
              )}
            </Button>

            {crudResults && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h4 className="font-medium">Test Results:</h4>
                  <Badge className={crudResults.summary.overallSuccess ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                    {crudResults.summary.successfulTests}/{crudResults.summary.totalTests} Passed
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  {crudResults.tests.map((test: TestResult, index: number) => (
                    <div key={index} className="p-3 bg-gray-50 rounded-lg">
                      <div className="flex items-center justify-between mb-1">
                        <div className="flex items-center gap-2">
                          {getStatusIcon(test.success)}
                          <span className="text-sm font-medium">{test.name}</span>
                        </div>
                        {getSourceBadge(test.source)}
                      </div>
                      <p className="text-xs text-gray-600 ml-6">{test.message}</p>
                      {test.error && (
                        <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded text-xs text-red-700">
                          <strong>Error:</strong> {test.error.message || JSON.stringify(test.error)}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Environment Check */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Environment Check</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-2 text-sm">
            <div className="flex justify-between">
              <span>NEXT_PUBLIC_SUPABASE_URL:</span>
              <Badge className={process.env.NEXT_PUBLIC_SUPABASE_URL ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                {process.env.NEXT_PUBLIC_SUPABASE_URL ? 'Present' : 'Missing'}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span>NEXT_PUBLIC_SUPABASE_ANON_KEY:</span>
              <Badge className={process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}>
                {process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ? 'Present' : 'Missing'}
              </Badge>
            </div>
            <div className="flex justify-between">
              <span>Environment:</span>
              <Badge className="bg-blue-100 text-blue-800">
                {process.env.NODE_ENV || 'development'}
              </Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
