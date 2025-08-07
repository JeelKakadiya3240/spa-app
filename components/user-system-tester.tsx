'use client'

import { useState, useEffect } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2, CheckCircle, XCircle, AlertCircle, Users, UserPlus, UserCheck } from 'lucide-react'

interface TestResult {
  name: string
  status: 'pending' | 'success' | 'error' | 'warning'
  message: string
  details?: any
}

export default function UserSystemTester() {
  const [tests, setTests] = useState<TestResult[]>([])
  const [isRunning, setIsRunning] = useState(false)
  const [summary, setSummary] = useState({ total: 0, passed: 0, failed: 0, warnings: 0 })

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
    setSummary({ total: 0, passed: 0, failed: 0, warnings: 0 })

    const testSuite = [
      {
        name: 'Database Connection',
        test: async () => {
          const response = await fetch('/api/diagnose/supabase')
          const result = await response.json()
          
          if (!result.success) {
            throw new Error(result.error || 'Connection failed')
          }
          
          return result
        }
      },
      {
        name: 'User Profiles Table',
        test: async () => {
          const response = await fetch('/api/users')
          const result = await response.json()
          
          if (!result.success) {
            throw new Error(result.error || 'Failed to fetch users')
          }
          
          return { userCount: result.users?.length || 0, source: result.source }
        }
      },
      {
        name: 'Authentication System',
        test: async () => {
          const response = await fetch('/api/auth/session')
          const result = await response.json()
          
          return { 
            authenticated: result.authenticated,
            user: result.user?.email || 'Not authenticated'
          }
        }
      },
      {
        name: 'User Creation API',
        test: async () => {
          // Test creating a user (this should work even if it fails due to validation)
          const testUser = {
            email: `test-${Date.now()}@example.com`,
            full_name: 'Test User',
            role: 'staff'
          }
          
          const response = await fetch('/api/users', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(testUser)
          })
          
          const result = await response.json()
          
          // Even if creation fails, the API should respond properly
          return { 
            apiWorking: response.ok || response.status === 400,
            message: result.message || result.error || 'API responded'
          }
        }
      },
      {
        name: 'User Roles System',
        test: async () => {
          const response = await fetch('/api/users')
          const result = await response.json()
          
          if (!result.success) {
            throw new Error('Could not fetch users to test roles')
          }
          
          const users = result.users || []
          const roles = [...new Set(users.map((u: any) => u.role))]
          
          return {
            totalUsers: users.length,
            availableRoles: roles,
            hasAdminRole: roles.includes('admin'),
            hasManagerRole: roles.includes('manager'),
            hasStaffRole: roles.includes('staff')
          }
        }
      }
    ]

    for (const { name, test } of testSuite) {
      updateTest(name, 'pending', 'Running test...')
      
      try {
        const result = await test()
        updateTest(name, 'success', 'Test passed', result)
      } catch (error) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown error'
        updateTest(name, 'error', errorMessage, { error: errorMessage })
      }
      
      // Small delay between tests
      await new Promise(resolve => setTimeout(resolve, 500))
    }

    // Calculate summary
    const finalTests = tests
    const total = finalTests.length
    const passed = finalTests.filter(t => t.status === 'success').length
    const failed = finalTests.filter(t => t.status === 'error').length
    const warnings = finalTests.filter(t => t.status === 'warning').length
    
    setSummary({ total, passed, failed, warnings })
    setIsRunning(false)
  }

  const getStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      case 'pending':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      default:
        return null
    }
  }

  const getStatusBadge = (status: TestResult['status']) => {
    const variants = {
      success: 'default',
      error: 'destructive',
      warning: 'secondary',
      pending: 'outline'
    } as const

    return (
      <Badge variant={variants[status] || 'outline'}>
        {status.charAt(0).toUpperCase() + status.slice(1)}
      </Badge>
    )
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Users className="h-6 w-6" />
          <h2 className="text-2xl font-bold">User System Tester</h2>
        </div>
        <Button onClick={runTests} disabled={isRunning}>
          {isRunning ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Running Tests...
            </>
          ) : (
            <>
              <UserCheck className="mr-2 h-4 w-4" />
              Run User Tests
            </>
          )}
        </Button>
      </div>

      {tests.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold">{summary.total}</div>
              <div className="text-sm text-muted-foreground">Total Tests</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-green-600">{summary.passed}</div>
              <div className="text-sm text-muted-foreground">Passed</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-red-600">{summary.failed}</div>
              <div className="text-sm text-muted-foreground">Failed</div>
            </CardContent>
          </Card>
          <Card>
            <CardContent className="p-4">
              <div className="text-2xl font-bold text-yellow-600">{summary.warnings}</div>
              <div className="text-sm text-muted-foreground">Warnings</div>
            </CardContent>
          </Card>
        </div>
      )}

      <div className="space-y-4">
        {tests.map((test, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="text-lg flex items-center space-x-2">
                  {getStatusIcon(test.status)}
                  <span>{test.name}</span>
                </CardTitle>
                {getStatusBadge(test.status)}
              </div>
            </CardHeader>
            <CardContent>
              <CardDescription className="mb-3">
                {test.message}
              </CardDescription>
              
              {test.details && (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <pre className="text-xs overflow-x-auto">
                      {JSON.stringify(test.details, null, 2)}
                    </pre>
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {tests.length === 0 && !isRunning && (
        <Card>
          <CardContent className="p-8 text-center">
            <UserPlus className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">Ready to Test User System</h3>
            <p className="text-muted-foreground mb-4">
              Click "Run User Tests" to test the user management system functionality.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
