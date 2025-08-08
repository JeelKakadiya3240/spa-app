'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Loader2, CheckCircle, XCircle, AlertCircle } from 'lucide-react'
import { signIn } from '@/lib/auth'

interface DebugResult {
  step: string
  status: 'success' | 'error' | 'warning'
  message: string
  details?: any
}

export default function DebugLoginPage() {
  const [email, setEmail] = useState('admin@jsospa.com')
  const [password, setPassword] = useState('password123')
  const [isLoading, setIsLoading] = useState(false)
  const [debugResults, setDebugResults] = useState<DebugResult[]>([])
  const [systemStatus, setSystemStatus] = useState<{
    auth: boolean
    database: boolean
    rls: boolean
  }>({ auth: false, database: false, rls: false })

  const checkSystemStatus = async () => {
    try {
      // Check authentication system
      const authResponse = await fetch('/api/debug/auth')
      const authData = await authResponse.json()
      
      // Check database connection
      const dbResponse = await fetch('/api/debug/database')
      const dbData = await dbResponse.json()
      
      // Check RLS policies
      const rlsResponse = await fetch('/api/debug/rls')
      const rlsData = await rlsResponse.json()
      
      setSystemStatus({
        auth: authData.success,
        database: dbData.success,
        rls: rlsData.success
      })
    } catch (error) {
      console.error('System status check failed:', error)
    }
  }

  const runAuthenticationTest = async () => {
    setIsLoading(true)
    setDebugResults([])
    
    const results: DebugResult[] = []
    
    try {
      results.push({
        step: 'Starting Authentication',
        status: 'success',
        message: `Testing login for: ${email}`
      })
      
      const authResult = await signIn(email, password)
      
      if (authResult.success) {
        results.push({
          step: 'Authentication Complete',
          status: 'success',
          message: 'Login successful!',
          details: {
            user: authResult.user,
            step: authResult.step
          }
        })
      } else {
        results.push({
          step: 'Authentication Failed',
          status: 'error',
          message: authResult.error || 'Unknown error',
          details: {
            step: authResult.step,
            suggestion: authResult.suggestion,
            details: authResult.details
          }
        })
      }
      
    } catch (error) {
      results.push({
        step: 'Unexpected Error',
        status: 'error',
        message: error instanceof Error ? error.message : 'Unknown error occurred',
        details: error
      })
    }
    
    setDebugResults(results)
    setIsLoading(false)
  }

  // Check system status on component mount
  useState(() => {
    checkSystemStatus()
  })

  const getStatusIcon = (status: boolean) => {
    return status ? (
      <CheckCircle className="h-5 w-5 text-green-500" />
    ) : (
      <XCircle className="h-5 w-5 text-red-500" />
    )
  }

  const getResultIcon = (status: string) => {
    switch (status) {
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />
      default:
        return null
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Authentication Debug Dashboard</h1>
          <p className="mt-2 text-gray-600">Comprehensive authentication and database diagnostics</p>
        </div>

        {/* System Status */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Authentication</p>
                  <p className="text-2xl font-bold">
                    {systemStatus.auth ? 'Working' : 'Error'}
                  </p>
                </div>
                {getStatusIcon(systemStatus.auth)}
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Database</p>
                  <p className="text-2xl font-bold">
                    {systemStatus.database ? 'Connected' : 'Error'}
                  </p>
                </div>
                {getStatusIcon(systemStatus.database)}
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">RLS Policies</p>
                  <p className="text-2xl font-bold">
                    {systemStatus.rls ? 'Active' : 'Error'}
                  </p>
                </div>
                {getStatusIcon(systemStatus.rls)}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Authentication Test */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              🔐 Authentication Test
            </CardTitle>
            <CardDescription>
              Test the complete authentication flow with your credentials
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="debug-email">Email</Label>
                <Input
                  id="debug-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@jsospa.com"
                />
              </div>
              <div>
                <Label htmlFor="debug-password">Password</Label>
                <Input
                  id="debug-password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="password123"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={runAuthenticationTest}
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Testing Authentication...
                  </>
                ) : (
                  'Test Authentication'
                )}
              </Button>
              <Button
                variant="outline"
                onClick={checkSystemStatus}
              >
                Refresh Status
              </Button>
            </div>

            {/* Debug Results */}
            {debugResults.length > 0 && (
              <div className="space-y-2">
                <h3 className="font-medium">Debug Results:</h3>
                {debugResults.map((result, index) => (
                  <Alert key={index} variant={result.status === 'error' ? 'destructive' : 'default'}>
                    <div className="flex items-start gap-2">
                      {getResultIcon(result.status)}
                      <div className="flex-1">
                        <div className="flex items-center gap-2">
                          <Badge variant="outline">{result.step}</Badge>
                          <span className="text-sm">{result.message}</span>
                        </div>
                        {result.details && (
                          <details className="mt-2">
                            <summary className="text-xs text-gray-500 cursor-pointer">
                              View Details
                            </summary>
                            <pre className="mt-1 text-xs bg-gray-100 p-2 rounded overflow-auto">
                              {JSON.stringify(result.details, null, 2)}
                            </pre>
                          </details>
                        )}
                      </div>
                    </div>
                  </Alert>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Button
                variant="outline"
                onClick={() => window.open('/login', '_blank')}
              >
                Open Login Page
              </Button>
              <Button
                variant="outline"
                onClick={() => window.open('/dashboard', '_blank')}
              >
                Open Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
