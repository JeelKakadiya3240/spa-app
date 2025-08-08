'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { ChevronDown, CheckCircle, XCircle, AlertTriangle, Loader2 } from 'lucide-react'

interface DebugResult {
  success: boolean
  message?: string
  error?: string
  step?: string
  details?: any
  user?: any
  authUser?: any
  steps?: string[]
  suggestion?: string
  allProfiles?: any[]
  debugInfo?: any
}

interface DatabaseResult {
  success: boolean
  tables?: any
  error?: string
}

interface RLSResult {
  success: boolean
  tests?: {
    anonClient: {
      success: boolean
      recordCount: number
      data?: any[]
      error?: string
    }
    serviceRoleClient: {
      success: boolean
      recordCount: number
      data?: any[]
      error?: string
    }
  }
  diagnosis?: {
    issue: string
    recommendation: string
  }
  rlsStatus?: any
  policies?: any[]
  error?: string
}

export default function DebugLoginPage() {
  const [email, setEmail] = useState('admin@jsospa.com')
  const [password, setPassword] = useState('password123')
  const [authResult, setAuthResult] = useState<DebugResult | null>(null)
  const [databaseResult, setDatabaseResult] = useState<DatabaseResult | null>(null)
  const [rlsResult, setRLSResult] = useState<RLSResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isDatabaseLoading, setIsDatabaseLoading] = useState(false)
  const [isRLSLoading, setIsRLSLoading] = useState(false)

  const debugAuthentication = async () => {
    setIsLoading(true)
    setAuthResult(null)

    try {
      const response = await fetch('/api/debug/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const result = await response.json()
      setAuthResult(result)
    } catch (error) {
      setAuthResult({
        success: false,
        error: error instanceof Error ? error.message : 'Network error occurred'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const checkDatabase = async () => {
    setIsDatabaseLoading(true)
    setDatabaseResult(null)

    try {
      const response = await fetch('/api/debug/database')
      const result = await response.json()
      setDatabaseResult(result)
    } catch (error) {
      setDatabaseResult({
        success: false,
        error: error instanceof Error ? error.message : 'Network error occurred'
      })
    } finally {
      setIsDatabaseLoading(false)
    }
  }

  const checkRLS = async () => {
    setIsRLSLoading(true)
    setRLSResult(null)

    try {
      const response = await fetch('/api/debug/rls')
      const result = await response.json()
      setRLSResult(result)
    } catch (error) {
      setRLSResult({
        success: false,
        error: error instanceof Error ? error.message : 'Network error occurred'
      })
    } finally {
      setIsRLSLoading(false)
    }
  }

  const getStatusIcon = (success: boolean) => {
    return success ? (
      <CheckCircle className="h-5 w-5 text-green-600" />
    ) : (
      <XCircle className="h-5 w-5 text-red-600" />
    )
  }

  const getAlertVariant = (success: boolean) => {
    return success ? 'default' : 'destructive'
  }

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-6xl mx-auto space-y-6">
        {/* Header */}
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Authentication Debug Dashboard</h1>
          <p className="mt-2 text-gray-600">Comprehensive authentication and database diagnostics</p>
        </div>

        {/* Quick Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card className="border-l-4 border-l-blue-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Authentication</p>
                  <p className="text-2xl font-bold">
                    {authResult ? (authResult.success ? 'Working' : 'Failed') : 'Not Tested'}
                  </p>
                </div>
                {authResult && getStatusIcon(authResult.success)}
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-green-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Database</p>
                  <p className="text-2xl font-bold">
                    {databaseResult ? (databaseResult.success ? 'Connected' : 'Error') : 'Not Tested'}
                  </p>
                </div>
                {databaseResult && getStatusIcon(databaseResult.success)}
              </div>
            </CardContent>
          </Card>

          <Card className="border-l-4 border-l-purple-500">
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">RLS Policies</p>
                  <p className="text-2xl font-bold">
                    {rlsResult ? (rlsResult.success ? 'Active' : 'Error') : 'Not Tested'}
                  </p>
                </div>
                {rlsResult && getStatusIcon(rlsResult.success)}
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Enter email address"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter password"
                />
              </div>
              <Button 
                onClick={debugAuthentication} 
                disabled={isLoading || !email || !password}
                className="w-full"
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

              {authResult && (
                <div className="space-y-3">
                  <Alert variant={getAlertVariant(authResult.success)}>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(authResult.success)}
                      <span className="font-medium">
                        {authResult.success ? 'Authentication Successful!' : 'Authentication Failed'}
                      </span>
                    </div>
                    <AlertDescription className="mt-2">
                      {authResult.success ? (
                        <div className="space-y-1">
                          <div>✅ User profile found and verified</div>
                          <div>✅ Supabase Auth successful</div>
                          {authResult.user && (
                            <div className="mt-2 p-2 bg-green-50 rounded">
                              <strong>User Details:</strong>
                              <br />Name: {authResult.user.full_name}
                              <br />Email: {authResult.user.email}
                              <br />Role: {authResult.user.role}
                            </div>
                          )}
                        </div>
                      ) : (
                        <div className="space-y-1">
                          <div>❌ Error: {authResult.error}</div>
                          {authResult.step && <div>Failed at: {authResult.step}</div>}
                          {authResult.suggestion && (
                            <div className="font-medium text-blue-600">
                              💡 Suggestion: {authResult.suggestion}
                            </div>
                          )}
                          {authResult.debugInfo && authResult.debugInfo.allProfiles && (
                            <div className="mt-2 p-2 bg-blue-50 rounded">
                              <strong>Available Users ({authResult.debugInfo.totalProfiles}):</strong>
                              <ul className="list-disc list-inside mt-1">
                                {authResult.debugInfo.allProfiles.map((profile: any, index: number) => (
                                  <li key={index} className="text-sm">
                                    {profile.email} ({profile.role}) - {profile.is_active ? 'Active' : 'Inactive'}
                                  </li>
                                ))}
                              </ul>
                            </div>
                          )}
                        </div>
                      )}
                    </AlertDescription>
                  </Alert>

                  <Collapsible>
                    <CollapsibleTrigger className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800">
                      <ChevronDown className="h-4 w-4" />
                      View Full Authentication Debug Info
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <pre className="mt-2 p-3 bg-gray-100 rounded text-xs overflow-auto max-h-64">
                        {JSON.stringify(authResult, null, 2)}
                      </pre>
                    </CollapsibleContent>
                  </Collapsible>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Database Test */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                🗄️ Database Test
              </CardTitle>
              <CardDescription>
                Check database connectivity and table structure
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button 
                onClick={checkDatabase} 
                disabled={isDatabaseLoading}
                className="w-full"
                variant="outline"
              >
                {isDatabaseLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Checking Database...
                  </>
                ) : (
                  'Check Database Structure'
                )}
              </Button>

              {databaseResult && (
                <div className="space-y-3">
                  <Alert variant={getAlertVariant(databaseResult.success)}>
                    <div className="flex items-center gap-2">
                      {getStatusIcon(databaseResult.success)}
                      <span className="font-medium">
                        {databaseResult.success ? 'Database Connected' : 'Database Error'}
                      </span>
                    </div>
                    {databaseResult.error && (
                      <AlertDescription className="mt-2">
                        Error: {databaseResult.error}
                      </AlertDescription>
                    )}
                  </Alert>

                  {databaseResult.success && databaseResult.tables && (
                    <div className="space-y-2">
                      <h4 className="font-medium">Table Status:</h4>
                      {Object.entries(databaseResult.tables).map(([tableName, tableInfo]: [string, any]) => (
                        <div key={tableName} className="flex items-center justify-between p-2 bg-gray-50 rounded">
                          <span className="font-medium">{tableName}</span>
                          <div className="flex items-center gap-2">
                            {tableInfo.exists ? (
                              <CheckCircle className="h-4 w-4 text-green-600" />
                            ) : (
                              <XCircle className="h-4 w-4 text-red-600" />
                            )}
                            <span className="text-sm">
                              {tableInfo.exists ? `${tableInfo.count} records` : 'Not found'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  <Collapsible>
                    <CollapsibleTrigger className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800">
                      <ChevronDown className="h-4 w-4" />
                      View Full Database Info
                    </CollapsibleTrigger>
                    <CollapsibleContent>
                      <pre className="mt-2 p-3 bg-gray-100 rounded text-xs overflow-auto max-h-64">
                        {JSON.stringify(databaseResult, null, 2)}
                      </pre>
                    </CollapsibleContent>
                  </Collapsible>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* RLS Test */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              🔒 Row Level Security (RLS) Test
            </CardTitle>
            <CardDescription>
              Check RLS policies and permissions for user_profiles table
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <Button 
              onClick={checkRLS} 
              disabled={isRLSLoading}
              className="w-full"
              variant="outline"
            >
              {isRLSLoading ? (
                <>
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                  Checking RLS Status...
                </>
              ) : (
                'Check RLS Status & Policies'
              )}
            </Button>

            {rlsResult && (
              <div className="space-y-4">
                {rlsResult.success ? (
                  <div className="space-y-4">
                    <Alert variant="default">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <AlertDescription>
                        RLS check completed successfully
                      </AlertDescription>
                    </Alert>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 border rounded-lg">
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          👤 Anonymous Client Test
                        </h4>
                        <div className="flex items-center gap-2 mb-2">
                          {rlsResult.tests?.anonClient.success ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-600" />
                          )}
                          <span>Records Found: {rlsResult.tests?.anonClient.recordCount || 0}</span>
                        </div>
                        {rlsResult.tests?.anonClient.error && (
                          <p className="text-sm text-red-600">{rlsResult.tests.anonClient.error}</p>
                        )}
                        {rlsResult.tests?.anonClient.data && rlsResult.tests.anonClient.data.length > 0 && (
                          <div className="mt-2">
                            <p className="text-sm font-medium">Sample Data:</p>
                            <ul className="text-xs space-y-1 mt-1">
                              {rlsResult.tests.anonClient.data.slice(0, 3).map((user: any, index: number) => (
                                <li key={index} className="bg-gray-50 p-1 rounded">
                                  {user.email} ({user.role})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <div className="p-4 border rounded-lg">
                        <h4 className="font-medium mb-2 flex items-center gap-2">
                          🔑 Service Role Client Test
                        </h4>
                        <div className="flex items-center gap-2 mb-2">
                          {rlsResult.tests?.serviceRoleClient.success ? (
                            <CheckCircle className="h-4 w-4 text-green-600" />
                          ) : (
                            <XCircle className="h-4 w-4 text-red-600" />
                          )}
                          <span>Records Found: {rlsResult.tests?.serviceRoleClient.recordCount || 0}</span>
                        </div>
                        {rlsResult.tests?.serviceRoleClient.error && (
                          <p className="text-sm text-red-600">{rlsResult.tests.serviceRoleClient.error}</p>
                        )}
                        {rlsResult.tests?.serviceRoleClient.data && rlsResult.tests.serviceRoleClient.data.length > 0 && (
                          <div className="mt-2">
                            <p className="text-sm font-medium">Sample Data:</p>
                            <ul className="text-xs space-y-1 mt-1">
                              {rlsResult.tests.serviceRoleClient.data.slice(0, 3).map((user: any, index: number) => (
                                <li key={index} className="bg-gray-50 p-1 rounded">
                                  {user.email} ({user.role})
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>
                    </div>

                    {rlsResult.diagnosis && (
                      <Alert className={
                        rlsResult.diagnosis.issue === 'DATA_ACCESSIBLE' ? 'border-green-200 bg-green-50' :
                        rlsResult.diagnosis.issue === 'RLS_BLOCKING_ANON' ? 'border-yellow-200 bg-yellow-50' :
                        'border-red-200 bg-red-50'
                      }>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          <div className="font-medium">
                            Status: {rlsResult.diagnosis.issue.replace(/_/g, ' ')}
                          </div>
                          <div className="mt-1">{rlsResult.diagnosis.recommendation}</div>
                        </AlertDescription>
                      </Alert>
                    )}

                    {rlsResult.policies && rlsResult.policies.length > 0 && (
                      <div className="p-4 bg-blue-50 rounded-lg">
                        <h4 className="font-medium mb-2">Active RLS Policies ({rlsResult.policies.length}):</h4>
                        <ul className="space-y-1">
                          {rlsResult.policies.map((policy: any, index: number) => (
                            <li key={index} className="text-sm">
                              <span className="font-medium">{policy.policyname}</span>
                              <span className="text-gray-600 ml-2">
                                ({policy.cmd} for {policy.roles?.join(', ') || 'all'})
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}
                  </div>
                ) : (
                  <Alert variant="destructive">
                    <XCircle className="h-4 w-4" />
                    <AlertDescription>
                      RLS Check Failed: {rlsResult.error}
                    </AlertDescription>
                  </Alert>
                )}

                <Collapsible>
                  <CollapsibleTrigger className="flex items-center gap-2 text-sm text-gray-600 hover:text-gray-800">
                    <ChevronDown className="h-4 w-4" />
                    View Full RLS Debug Info
                  </CollapsibleTrigger>
                  <CollapsibleContent>
                    <pre className="mt-2 p-3 bg-gray-100 rounded text-xs overflow-auto max-h-64">
                      {JSON.stringify(rlsResult, null, 2)}
                    </pre>
                  </CollapsibleContent>
                </Collapsible>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Test other parts of the application
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <Button
                onClick={() => window.open('/login', '_blank')}
                variant="outline"
                className="w-full"
              >
                🔐 Open Login Page
              </Button>
              <Button
                onClick={() => window.open('/dashboard', '_blank')}
                variant="outline"
                className="w-full"
              >
                📊 Try Dashboard
              </Button>
              <Button
                onClick={() => window.open('/users', '_blank')}
                variant="outline"
                className="w-full"
              >
                👥 User Management
              </Button>
              <Button
                onClick={() => window.location.reload()}
                variant="outline"
                className="w-full"
              >
                🔄 Refresh Page
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
