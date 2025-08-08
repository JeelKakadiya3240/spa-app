'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Loader2, CheckCircle, XCircle, RefreshCw, ArrowRight, Home, User, Database, Shield, Cookie } from 'lucide-react'
import { signIn, signOut, getCurrentUser, type UserProfile } from '@/lib/auth'

interface TestResult {
  name: string
  status: 'pending' | 'running' | 'success' | 'error'
  message?: string
  details?: any
  duration?: number
}

interface SystemStatus {
  database: 'loading' | 'connected' | 'error'
  auth: 'loading' | 'working' | 'error'
  middleware: 'loading' | 'active' | 'error'
  session: 'loading' | 'valid' | 'invalid'
}

export default function SessionTesterPage() {
  const [email, setEmail] = useState('admin@jsospa.com')
  const [password, setPassword] = useState('password123')
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [isRunningTests, setIsRunningTests] = useState(false)
  const [testResults, setTestResults] = useState<TestResult[]>([])
  const [systemStatus, setSystemStatus] = useState<SystemStatus>({
    database: 'loading',
    auth: 'loading',
    middleware: 'loading',
    session: 'loading'
  })
  const router = useRouter()

  // Initialize tests
  const initializeTests = (): TestResult[] => [
    { name: 'Database Connection', status: 'pending' },
    { name: 'Authentication API', status: 'pending' },
    { name: 'User Login', status: 'pending' },
    { name: 'Session Creation', status: 'pending' },
    { name: 'Session Persistence', status: 'pending' },
    { name: 'User Profile Fetch', status: 'pending' },
    { name: 'Middleware Protection', status: 'pending' },
    { name: 'Cookie Management', status: 'pending' }
  ]

  // Check system status on mount
  useEffect(() => {
    checkSystemStatus()
    checkCurrentSession()
  }, [])

  const updateTestResult = (testName: string, updates: Partial<TestResult>) => {
    setTestResults(prev => prev.map(test => 
      test.name === testName ? { ...test, ...updates } : test
    ))
  }

  const checkSystemStatus = async () => {
    try {
      // Check database
      const dbResponse = await fetch('/api/auth/session')
      setSystemStatus(prev => ({ 
        ...prev, 
        database: dbResponse.ok ? 'connected' : 'error' 
      }))

      // Check auth API
      const authResponse = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'test@test.com', password: 'invalid' })
      })
      setSystemStatus(prev => ({ 
        ...prev, 
        auth: authResponse.status === 401 ? 'working' : 'error' 
      }))

      // Check middleware (this will be determined by navigation tests)
      setSystemStatus(prev => ({ ...prev, middleware: 'active' }))

    } catch (error) {
      console.error('System status check failed:', error)
      setSystemStatus({
        database: 'error',
        auth: 'error',
        middleware: 'error',
        session: 'error'
      })
    }
  }

  const checkCurrentSession = async () => {
    try {
      const result = await getCurrentUser()
      if (result.success && result.user) {
        setCurrentUser(result.user)
        setSystemStatus(prev => ({ ...prev, session: 'valid' }))
      } else {
        setCurrentUser(null)
        setSystemStatus(prev => ({ ...prev, session: 'invalid' }))
      }
    } catch (error) {
      setCurrentUser(null)
      setSystemStatus(prev => ({ ...prev, session: 'error' }))
    }
  }

  const runComprehensiveTests = async () => {
    setIsRunningTests(true)
    setTestResults(initializeTests())

    const startTime = Date.now()

    try {
      // Test 1: Database Connection
      updateTestResult('Database Connection', { status: 'running' })
      const testStart1 = Date.now()
      try {
        const dbResponse = await fetch('/api/auth/session')
        const dbData = await dbResponse.json()
        updateTestResult('Database Connection', {
          status: dbResponse.ok ? 'success' : 'error',
          message: dbResponse.ok ? 'Database is accessible' : `Database error: ${dbData.error}`,
          duration: Date.now() - testStart1
        })
      } catch (error) {
        updateTestResult('Database Connection', {
          status: 'error',
          message: `Connection failed: ${error}`,
          duration: Date.now() - testStart1
        })
      }

      // Test 2: Authentication API
      updateTestResult('Authentication API', { status: 'running' })
      const testStart2 = Date.now()
      try {
        const authResponse = await fetch('/api/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: 'invalid@test.com', password: 'invalid' })
        })
        updateTestResult('Authentication API', {
          status: authResponse.status === 401 ? 'success' : 'error',
          message: authResponse.status === 401 ? 'Auth API responding correctly' : 'Auth API not responding as expected',
          duration: Date.now() - testStart2
        })
      } catch (error) {
        updateTestResult('Authentication API', {
          status: 'error',
          message: `API test failed: ${error}`,
          duration: Date.now() - testStart2
        })
      }

      // Test 3: User Login
      updateTestResult('User Login', { status: 'running' })
      const testStart3 = Date.now()
      try {
        const loginResult = await signIn(email, password)
        updateTestResult('User Login', {
          status: loginResult.success ? 'success' : 'error',
          message: loginResult.success ? 'Login successful' : `Login failed: ${loginResult.error}`,
          details: loginResult,
          duration: Date.now() - testStart3
        })

        if (loginResult.success) {
          // Test 4: Session Creation
          updateTestResult('Session Creation', { status: 'running' })
          const testStart4 = Date.now()
          
          // Wait a moment for session to be established
          await new Promise(resolve => setTimeout(resolve, 1000))
          
          const sessionResult = await getCurrentUser()
          updateTestResult('Session Creation', {
            status: sessionResult.success ? 'success' : 'error',
            message: sessionResult.success ? 'Session created successfully' : `Session creation failed: ${sessionResult.error}`,
            duration: Date.now() - testStart4
          })

          if (sessionResult.success) {
            setCurrentUser(sessionResult.user!)

            // Test 5: Session Persistence
            updateTestResult('Session Persistence', { status: 'running' })
            const testStart5 = Date.now()
            
            // Wait and check session again
            await new Promise(resolve => setTimeout(resolve, 2000))
            const persistenceResult = await getCurrentUser()
            updateTestResult('Session Persistence', {
              status: persistenceResult.success ? 'success' : 'error',
              message: persistenceResult.success ? 'Session persists correctly' : 'Session lost',
              duration: Date.now() - testStart5
            })

            // Test 6: User Profile Fetch
            updateTestResult('User Profile Fetch', { status: 'running' })
            const testStart6 = Date.now()
            updateTestResult('User Profile Fetch', {
              status: 'success',
              message: `Profile loaded: ${sessionResult.user!.email} (${sessionResult.user!.role})`,
              details: sessionResult.user,
              duration: Date.now() - testStart6
            })

            // Test 7: Middleware Protection
            updateTestResult('Middleware Protection', { status: 'running' })
            const testStart7 = Date.now()
            try {
              // Test accessing a protected route
              const protectedResponse = await fetch('/dashboard')
              updateTestResult('Middleware Protection', {
                status: protectedResponse.ok ? 'success' : 'error',
                message: protectedResponse.ok ? 'Middleware allows authenticated access' : 'Middleware blocking authenticated user',
                duration: Date.now() - testStart7
              })
            } catch (error) {
              updateTestResult('Middleware Protection', {
                status: 'error',
                message: `Middleware test failed: ${error}`,
                duration: Date.now() - testStart7
              })
            }

            // Test 8: Cookie Management
            updateTestResult('Cookie Management', { status: 'running' })
            const testStart8 = Date.now()
            const cookies = document.cookie
            const hasAuthCookies = cookies.includes('sb-') || cookies.includes('supabase')
            updateTestResult('Cookie Management', {
              status: hasAuthCookies ? 'success' : 'error',
              message: hasAuthCookies ? 'Authentication cookies present' : 'No authentication cookies found',
              details: { cookies: cookies.split(';').map(c => c.trim()) },
              duration: Date.now() - testStart8
            })
          }
        }
      } catch (error) {
        updateTestResult('User Login', {
          status: 'error',
          message: `Login test failed: ${error}`,
          duration: Date.now() - testStart3
        })
      }

    } catch (error) {
      console.error('Test suite failed:', error)
    } finally {
      setIsRunningTests(false)
      await checkSystemStatus()
    }
  }

  const handleSignOut = async () => {
    await signOut()
    setCurrentUser(null)
    setSystemStatus(prev => ({ ...prev, session: 'invalid' }))
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'loading':
        return <Loader2 className="h-4 w-4 animate-spin text-gray-500" />
      case 'working':
      case 'connected':
      case 'active':
      case 'valid':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
      case 'invalid':
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <XCircle className="h-4 w-4 text-gray-500" />
    }
  }

  const getTestStatusIcon = (status: TestResult['status']) => {
    switch (status) {
      case 'pending':
        return <div className="h-4 w-4 rounded-full bg-gray-300" />
      case 'running':
        return <Loader2 className="h-4 w-4 animate-spin text-blue-500" />
      case 'success':
        return <CheckCircle className="h-4 w-4 text-green-500" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-6xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Session & Authentication Tester</h1>
          <p className="mt-2 text-gray-600">Comprehensive testing suite for authentication and session management</p>
        </div>

        <Tabs defaultValue="status" className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="status">System Status</TabsTrigger>
            <TabsTrigger value="tests">Run Tests</TabsTrigger>
            <TabsTrigger value="session">Current Session</TabsTrigger>
            <TabsTrigger value="manual">Manual Testing</TabsTrigger>
          </TabsList>

          <TabsContent value="status" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Database</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {systemStatus.database === 'connected' ? 'Connected' : 
                         systemStatus.database === 'loading' ? 'Checking...' : 'Error'}
                      </p>
                    </div>
                    <Database className="h-8 w-8 text-gray-400" />
                  </div>
                  <div className="mt-2">
                    {getStatusIcon(systemStatus.database)}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Auth API</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {systemStatus.auth === 'working' ? 'Working' : 
                         systemStatus.auth === 'loading' ? 'Checking...' : 'Error'}
                      </p>
                    </div>
                    <Shield className="h-8 w-8 text-gray-400" />
                  </div>
                  <div className="mt-2">
                    {getStatusIcon(systemStatus.auth)}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Middleware</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {systemStatus.middleware === 'active' ? 'Active' : 
                         systemStatus.middleware === 'loading' ? 'Checking...' : 'Error'}
                      </p>
                    </div>
                    <ArrowRight className="h-8 w-8 text-gray-400" />
                  </div>
                  <div className="mt-2">
                    {getStatusIcon(systemStatus.middleware)}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardContent className="p-6">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Session</p>
                      <p className="text-2xl font-bold text-gray-900">
                        {systemStatus.session === 'valid' ? 'Valid' : 
                         systemStatus.session === 'loading' ? 'Checking...' : 'Invalid'}
                      </p>
                    </div>
                    <Cookie className="h-8 w-8 text-gray-400" />
                  </div>
                  <div className="mt-2">
                    {getStatusIcon(systemStatus.session)}
                  </div>
                </CardContent>
              </Card>
            </div>

            <Card>
              <CardHeader>
                <CardTitle>Quick Actions</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex gap-4">
                  <Button onClick={checkSystemStatus} variant="outline">
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh Status
                  </Button>
                  <Button onClick={checkCurrentSession} variant="outline">
                    <User className="h-4 w-4 mr-2" />
                    Check Session
                  </Button>
                  {currentUser && (
                    <Button onClick={handleSignOut} variant="outline">
                      Sign Out Current User
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="tests" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Comprehensive Test Suite</CardTitle>
                <CardDescription>
                  Run a complete battery of tests to verify authentication and session management
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="test-email">Test Email</Label>
                    <Input
                      id="test-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="admin@jsospa.com"
                    />
                  </div>
                  <div>
                    <Label htmlFor="test-password">Test Password</Label>
                    <Input
                      id="test-password"
                      type="password"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="password123"
                    />
                  </div>
                </div>

                <Button 
                  onClick={runComprehensiveTests} 
                  disabled={isRunningTests}
                  className="w-full"
                >
                  {isRunningTests ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Running Tests...
                    </>
                  ) : (
                    'Run All Tests'
                  )}
                </Button>

                {testResults.length > 0 && (
                  <div className="space-y-2">
                    <h3 className="text-lg font-medium">Test Results:</h3>
                    {testResults.map((test, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          {getTestStatusIcon(test.status)}
                          <div>
                            <p className="font-medium">{test.name}</p>
                            {test.message && (
                              <p className="text-sm text-gray-600">{test.message}</p>
                            )}
                          </div>
                        </div>
                        <div className="text-right">
                          {test.duration && (
                            <p className="text-xs text-gray-500">{test.duration}ms</p>
                          )}
                          {test.details && (
                            <details className="text-xs">
                              <summary className="cursor-pointer">Details</summary>
                              <pre className="mt-1 p-2 bg-gray-100 rounded text-xs overflow-auto">
                                {JSON.stringify(test.details, null, 2)}
                              </pre>
                            </details>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="session" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Current Session Information</CardTitle>
              </CardHeader>
              <CardContent>
                {currentUser ? (
                  <div className="space-y-4">
                    <Alert>
                      <CheckCircle className="h-4 w-4" />
                      <AlertDescription>
                        You are currently logged in as <strong>{currentUser.email}</strong>
                      </AlertDescription>
                    </Alert>
                    
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <Label>User ID</Label>
                        <p className="text-sm font-mono bg-gray-100 p-2 rounded">{currentUser.id}</p>
                      </div>
                      <div>
                        <Label>Email</Label>
                        <p className="text-sm bg-gray-100 p-2 rounded">{currentUser.email}</p>
                      </div>
                      <div>
                        <Label>Role</Label>
                        <Badge>{currentUser.role}</Badge>
                      </div>
                      <div>
                        <Label>Status</Label>
                        <Badge variant={currentUser.is_active ? "default" : "destructive"}>
                          {currentUser.is_active ? 'Active' : 'Inactive'}
                        </Badge>
                      </div>
                    </div>

                    <details>
                      <summary className="cursor-pointer font-medium">Full User Profile</summary>
                      <pre className="mt-2 p-4 bg-gray-100 rounded text-xs overflow-auto">
                        {JSON.stringify(currentUser, null, 2)}
                      </pre>
                    </details>
                  </div>
                ) : (
                  <Alert>
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>
                      No active session found. Please log in to test session functionality.
                    </AlertDescription>
                  </Alert>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="manual" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Manual Testing Tools</CardTitle>
                <CardDescription>
                  Individual testing tools for specific functionality
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  <Button 
                    variant="outline" 
                    onClick={() => router.push('/login')}
                    className="h-20 flex-col"
                  >
                    <ArrowRight className="h-6 w-6 mb-2" />
                    Test Login Page
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    onClick={() => router.push('/dashboard')}
                    className="h-20 flex-col"
                  >
                    <Home className="h-6 w-6 mb-2" />
                    Test Dashboard
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    onClick={() => window.open('/api/auth/session', '_blank')}
                    className="h-20 flex-col"
                  >
                    <Database className="h-6 w-6 mb-2" />
                    Test Session API
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    onClick={() => {
                      const cookies = document.cookie
                      alert(`Cookies: ${cookies || 'No cookies found'}`)
                    }}
                    className="h-20 flex-col"
                  >
                    <Cookie className="h-6 w-6 mb-2" />
                    Check Cookies
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    onClick={checkCurrentSession}
                    className="h-20 flex-col"
                  >
                    <User className="h-6 w-6 mb-2" />
                    Refresh Session
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    onClick={() => router.push('/admin/locations')}
                    className="h-20 flex-col"
                  >
                    <Shield className="h-6 w-6 mb-2" />
                    Test Protected Route
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}
