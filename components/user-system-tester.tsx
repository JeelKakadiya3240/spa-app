'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, CheckCircle, XCircle, AlertTriangle, Database, Users, Shield, Settings } from 'lucide-react'

interface TestResult {
  name: string
  status: 'pending' | 'success' | 'error' | 'warning'
  message: string
  details?: any
}

export default function UserSystemTester() {
  const [tests, setTests] = useState<TestResult[]>([])
  const [isRunning, setIsRunning] = useState(false)

  const updateTest = (name: string, status: TestResult['status'], message: string, details?: any) => {
    setTests(prev => {
      const existing = prev.find(t => t.name === name)
      if (existing) {
        existing.status = status
        existing.message = message
        existing.details = details
        return [...prev]
      } else {
        return [...prev, { name, status, message, details }]
      }
    })
  }

  const runTests = async () => {
    setIsRunning(true)
    setTests([])

    // Test 1: Database Connection
    updateTest('Database Connection', 'pending', 'Testing connection to Supabase...')
    try {
      const response = await fetch('/api/debug/environment')
      const result = await response.json()
      
      if (result.success) {
        updateTest('Database Connection', 'success', 'Successfully connected to database', result.data)
      } else {
        updateTest('Database Connection', 'error', result.error || 'Connection failed', result.details)
      }
    } catch (error) {
      updateTest('Database Connection', 'error', 'Failed to test connection', error)
    }

    // Test 2: Authentication System
    updateTest('Authentication System', 'pending', 'Testing auth system...')
    try {
      const response = await fetch('/api/auth/session')
      const result = await response.json()
      
      if (response.ok) {
        updateTest('Authentication System', 'success', 'Auth system working', result)
      } else {
        updateTest('Authentication System', 'warning', 'Auth system accessible but no session', result)
      }
    } catch (error) {
      updateTest('Authentication System', 'error', 'Auth system error', error)
    }

    // Test 3: User Profiles Table
    updateTest('User Profiles', 'pending', 'Checking user profiles table...')
    try {
      const response = await fetch('/api/users')
      const result = await response.json()
      
      if (response.ok && result.success) {
        updateTest('User Profiles', 'success', `Found ${result.data?.length || 0} user profiles`, result.data)
      } else {
        updateTest('User Profiles', 'error', result.error || 'Failed to fetch users', result)
      }
    } catch (error) {
      updateTest('User Profiles', 'error', 'Failed to check user profiles', error)
    }

    // Test 4: Locations System
    updateTest('Locations System', 'pending', 'Testing locations...')
    try {
      const response = await fetch('/api/locations')
      const result = await response.json()
      
      if (response.ok && result.success) {
        updateTest('Locations System', 'success', `Found ${result.data?.length || 0} locations`, result.data)
      } else {
        updateTest('Locations System', 'error', result.error || 'Failed to fetch locations', result)
      }
    } catch (error) {
      updateTest('Locations System', 'error', 'Failed to check locations', error)
    }

    // Test 5: Treatments System
    updateTest('Treatments System', 'pending', 'Testing treatments...')
    try {
      const response = await fetch('/api/treatments')
      const result = await response.json()
      
      if (response.ok && result.success) {
        updateTest('Treatments System', 'success', `Found ${result.data?.length || 0} treatments`, result.data)
      } else {
        updateTest('Treatments System', 'error', result.error || 'Failed to fetch treatments', result)
      }
    } catch (error) {
      updateTest('Treatments System', 'error', 'Failed to check treatments', error)
    }

    // Test 6: Environment Variables
    updateTest('Environment Setup', 'pending', 'Checking environment variables...')
    try {
      const hasSupabaseUrl = !!process.env.NEXT_PUBLIC_SUPABASE_URL
      const hasSupabaseKey = !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
      
      if (hasSupabaseUrl && hasSupabaseKey) {
        updateTest('Environment Setup', 'success', 'Environment variables configured', {
          supabaseUrl: hasSupabaseUrl,
          supabaseKey: hasSupabaseKey
        })
      } else {
        updateTest('Environment Setup', 'error', 'Missing environment variables', {
          supabaseUrl: hasSupabaseUrl,
          supabaseKey: hasSupabaseKey
        })
      }
    } catch (error) {
      updateTest('Environment Setup', 'error', 'Failed to check environment', error)
    }

    setIsRunning(false)
  }

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'pending':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'warning':
        return <AlertTriangle className="h-4 w-4 text-yellow-500" />
      default:
        return null
    }
  }

  const getStatusColor = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return 'bg-green-50 border-green-200'
      case 'error':
        return 'bg-red-50 border-red-200'
      case 'warning':
        return 'bg-yellow-50 border-yellow-200'
      default:
        return 'bg-gray-50 border-gray-200'
    }
  }

  const successCount = tests.filter(t => t.status === 'success').length
  const errorCount = tests.filter(t => t.status === 'error').length
  const warningCount = tests.filter(t => t.status === 'warning').length

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            User System Tester
          </CardTitle>
          <CardDescription>
            Comprehensive testing of the spa management system components
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-4 mb-6">
            <Button 
              onClick={runTests} 
              disabled={isRunning}
              className="flex items-center gap-2"
            >
              {isRunning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Running Tests...
                </>
              ) : (
                'Run System Tests'
              )}
            </Button>
            
            {tests.length > 0 && (
              <div className="flex items-center gap-4">
                <Badge variant="outline" className="text-green-600">
                  ✓ {successCount} Passed
                </Badge>
                {warningCount > 0 && (
                  <Badge variant="outline" className="text-yellow-600">
                    ⚠ {warningCount} Warnings
                  </Badge>
                )}
                {errorCount > 0 && (
                  <Badge variant="outline" className="text-red-600">
                    ✗ {errorCount} Failed
                  </Badge>
                )}
              </div>
            )}
          </div>

          {tests.length > 0 && (
            <div className="space-y-4">
              <Separator />
              
              <div className="grid gap-4">
                {tests.map((test, index) => (
                  <Card key={index} className={`${getStatusColor(test.status)} border`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center gap-3">
                          {getStatusIcon(test.status)}
                          <div>
                            <h4 className="font-medium">{test.name}</h4>
                            <p className="text-sm text-gray-600 mt-1">{test.message}</p>
                          </div>
                        </div>
                        
                        {test.details && (
                          <Badge variant="outline" className="text-xs">
                            Details Available
                          </Badge>
                        )}
                      </div>
                      
                      {test.details && (
                        <div className="mt-3 p-3 bg-white/50 rounded border">
                          <pre className="text-xs overflow-auto max-h-32">
                            {JSON.stringify(test.details, null, 2)}
                          </pre>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}

          {tests.length === 0 && !isRunning && (
            <Alert>
              <Database className="h-4 w-4" />
              <AlertDescription>
                Click "Run System Tests" to verify all system components are working correctly.
                This will test database connectivity, authentication, and core functionality.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* System Overview */}
      <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <Database className="h-8 w-8 mx-auto mb-2 text-blue-500" />
            <h3 className="font-medium">Database</h3>
            <p className="text-sm text-gray-600">Supabase Connection</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <Shield className="h-8 w-8 mx-auto mb-2 text-green-500" />
            <h3 className="font-medium">Authentication</h3>
            <p className="text-sm text-gray-600">User Auth System</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <Users className="h-8 w-8 mx-auto mb-2 text-purple-500" />
            <h3 className="font-medium">User Management</h3>
            <p className="text-sm text-gray-600">Profiles & Roles</p>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-4 text-center">
            <Settings className="h-8 w-8 mx-auto mb-2 text-orange-500" />
            <h3 className="font-medium">System Config</h3>
            <p className="text-sm text-gray-600">Environment Setup</p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
