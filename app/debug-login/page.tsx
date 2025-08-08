'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Loader2, CheckCircle, XCircle, RefreshCw, ArrowRight, Home } from 'lucide-react'
import { signIn } from '@/lib/auth'

interface SystemStatus {
  auth: 'loading' | 'working' | 'error'
  database: 'loading' | 'connected' | 'error'
  rls: 'loading' | 'active' | 'error'
}

interface AuthResult {
  success: boolean
  user?: any
  error?: string
  step?: string
  details?: any
}

export default function DebugLoginPage() {
  const [email, setEmail] = useState('admin@jsospa.com')
  const [password, setPassword] = useState('password123')
  const [isLoading, setIsLoading] = useState(false)
  const [authResult, setAuthResult] = useState<AuthResult | null>(null)
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    auth: 'loading',
    database: 'loading',
    rls: 'loading'
  })
  const router = useRouter()

  // Check system status on component mount
  useEffect(() => {
    checkSystemStatus()
  }, [])

  const checkSystemStatus = async () => {
    setSystemStatus({
      auth: 'loading',
      database: 'loading',
      rls: 'loading'
    })

    try {
      // Check authentication system
      const authResponse = await fetch('/api/debug/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'admin@jsospa.com', password: 'password123' })
      })
      const authData = await authResponse.json()

      // Check database connection
      const dbResponse = await fetch('/api/debug/database')
      const dbData = await dbResponse.json()

      // Check RLS policies
      const rlsResponse = await fetch('/api/debug/rls')
      const rlsData = await rlsResponse.json()

      setSystemStatus({
        auth: authData.success ? 'working' : 'error',
        database: dbData.connected ? 'connected' : 'error',
        rls: rlsData.policies_active ? 'active' : 'error'
      })

    } catch (error) {
      console.error('System status check failed:', error)
      setSystemStatus({
        auth: 'error',
        database: 'error',
        rls: 'error'
      })
    }
  }

  const testAuthentication = async () => {
    setIsLoading(true)
    setAuthResult(null)

    try {
      console.log('🔐 Testing authentication...')
      
      const result = await signIn(email, password)
      
      console.log('🔐 Authentication result:', result)
      setAuthResult(result)

    } catch (error) {
      console.error('❌ Authentication test error:', error)
      setAuthResult({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error occurred'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'loading':
        return <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
      case 'working':
      case 'connected':
      case 'active':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <XCircle className="h-4 w-4 text-gray-500" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'loading':
        return 'Checking...'
      case 'working':
        return 'Working'
      case 'connected':
        return 'Connected'
      case 'active':
        return 'Active'
      case 'error':
        return 'Error'
      default:
        return 'Unknown'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'working':
      case 'connected':
      case 'active':
        return 'border-l-blue-500'
      case 'error':
        return 'border-l-red-500'
      default:
        return 'border-l-gray-300'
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
          <Card className={`border-l-4 ${getStatusColor(systemStatus.auth)}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Authentication</p>
                  <p className="text-2xl font-bold text-gray-900">{getStatusText(systemStatus.auth)}</p>
                </div>
                {getStatusIcon(systemStatus.auth)}
              </div>
            </CardContent>
          </Card>

          <Card className={`border-l-4 ${getStatusColor(systemStatus.database)}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Database</p>
                  <p className="text-2xl font-bold text-gray-900">{getStatusText(systemStatus.database)}</p>
                </div>
                {getStatusIcon(systemStatus.database)}
              </div>
            </CardContent>
          </Card>

          <Card className={`border-l-4 ${getStatusColor(systemStatus.rls)}`}>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">RLS Policies</p>
                  <p className="text-2xl font-bold text-gray-900">{getStatusText(systemStatus.rls)}</p>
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
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@jsospa.com"
                />
              </div>
              <div>
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="password123"
                />
              </div>
            </div>

            <div className="flex gap-2">
              <Button
                onClick={testAuthentication}
                disabled={isLoading}
                className="flex-1"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Testing...
                  </>
                ) : (
                  'Test Authentication'
                )}
              </Button>
              <Button
                variant="outline"
                onClick={checkSystemStatus}
                disabled={isLoading}
              >
                <RefreshCw className="h-4 w-4" />
                Refresh Status
              </Button>
            </div>

            {/* Authentication Results */}
            {authResult && (
              <div className="mt-6">
                <h3 className="text-lg font-medium mb-4">Debug Results:</h3>
                
                {authResult.success ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                      <CheckCircle className="h-5 w-5 text-green-500" />
                      <span className="font-medium text-green-800">Starting Authentication</span>
                      <span className="text-green-600">Testing login for: {email}</span>
                    </div>
                    
                    <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                      <div className="flex items-center gap-2 mb-2">
                        <CheckCircle className="h-5 w-5 text-green-500" />
                        <span className="font-medium text-green-800">Authentication Complete</span>
                        <Badge variant="secondary" className="bg-green-100 text-green-800">Login successful!</Badge>
                      </div>
                      
                      <details className="mt-2">
                        <summary className="cursor-pointer text-sm text-green-700 hover:text-green-800">
                          ▼ View Details
                        </summary>
                        <pre className="mt-2 p-2 bg-white border rounded text-xs overflow-auto">
                          {JSON.stringify(authResult, null, 2)}
                        </pre>
                      </details>
                    </div>
                  </div>
                ) : (
                  <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
                    <div className="flex items-center gap-2 mb-2">
                      <XCircle className="h-5 w-5 text-red-500" />
                      <span className="font-medium text-red-800">Authentication Failed</span>
                    </div>
                    <p className="text-red-700 mb-2">{authResult.error}</p>
                    {authResult.step && (
                      <p className="text-sm text-red-600">Failed at step: {authResult.step}</p>
                    )}
                    
                    {authResult.details && (
                      <details className="mt-2">
                        <summary className="cursor-pointer text-sm text-red-700 hover:text-red-800">
                          ▼ View Error Details
                        </summary>
                        <pre className="mt-2 p-2 bg-white border rounded text-xs overflow-auto">
                          {JSON.stringify(authResult.details, null, 2)}
                        </pre>
                      </details>
                    )}
                  </div>
                )}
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
                onClick={() => router.push('/login')}
                className="flex items-center justify-center gap-2"
              >
                <ArrowRight className="h-4 w-4" />
                Open Login Page
              </Button>
              <Button
                variant="outline"
                onClick={() => router.push('/dashboard')}
                className="flex items-center justify-center gap-2"
              >
                <Home className="h-4 w-4" />
                Open Dashboard
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
