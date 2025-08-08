'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Loader2 } from 'lucide-react'

export default function DebugLoginPage() {
  const [email, setEmail] = useState('admin@jsospa.com')
  const [password, setPassword] = useState('password123')
  const [isLoading, setIsLoading] = useState(false)
  const [debugResult, setDebugResult] = useState<any>(null)
  const [databaseInfo, setDatabaseInfo] = useState<any>(null)

  const handleDebugAuth = async () => {
    setIsLoading(true)
    setDebugResult(null)

    try {
      const response = await fetch('/api/debug/auth', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const result = await response.json()
      setDebugResult(result)
    } catch (error) {
      setDebugResult({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    } finally {
      setIsLoading(false)
    }
  }

  const handleCheckDatabase = async () => {
    try {
      const response = await fetch('/api/debug/database')
      const result = await response.json()
      setDatabaseInfo(result)
    } catch (error) {
      setDatabaseInfo({
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      })
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 py-12 px-4">
      <div className="max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <h1 className="text-3xl font-bold text-gray-900">Login Debug Tool</h1>
          <p className="mt-2 text-gray-600">Diagnose authentication issues</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Auth Debug */}
          <Card>
            <CardHeader>
              <CardTitle>Authentication Debug</CardTitle>
              <CardDescription>
                Test the complete authentication flow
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
                  placeholder="admin@jsospa.com"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="password123"
                />
              </div>

              <Button
                onClick={handleDebugAuth}
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Debugging...
                  </>
                ) : (
                  'Debug Authentication'
                )}
              </Button>

              {debugResult && (
                <div className="mt-4">
                  <Alert variant={debugResult.success ? "default" : "destructive"}>
                    <AlertDescription>
                      <div className="space-y-2">
                        <div className="font-medium">
                          {debugResult.success ? '✅ Success' : '❌ Failed'}
                        </div>
                        {debugResult.error && (
                          <div className="text-sm">Error: {debugResult.error}</div>
                        )}
                        {debugResult.step && (
                          <div className="text-sm">Failed at: {debugResult.step}</div>
                        )}
                        {debugResult.suggestion && (
                          <div className="text-sm font-medium">
                            Suggestion: {debugResult.suggestion}
                          </div>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                  
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm text-gray-600">
                      View Full Debug Info
                    </summary>
                    <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto">
                      {JSON.stringify(debugResult, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Database Debug */}
          <Card>
            <CardHeader>
              <CardTitle>Database Debug</CardTitle>
              <CardDescription>
                Check database structure and sample data
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Button
                onClick={handleCheckDatabase}
                className="w-full"
                variant="outline"
              >
                Check Database Structure
              </Button>

              {databaseInfo && (
                <div className="mt-4">
                  <Alert variant={databaseInfo.success ? "default" : "destructive"}>
                    <AlertDescription>
                      <div className="space-y-2">
                        <div className="font-medium">
                          {databaseInfo.success ? '✅ Database Connected' : '❌ Database Error'}
                        </div>
                        {databaseInfo.error && (
                          <div className="text-sm">Error: {databaseInfo.error}</div>
                        )}
                      </div>
                    </AlertDescription>
                  </Alert>
                  
                  {databaseInfo.tables && (
                    <div className="mt-4 space-y-2">
                      {Object.entries(databaseInfo.tables).map(([tableName, info]: [string, any]) => (
                        <div key={tableName} className="p-2 bg-gray-50 rounded">
                          <div className="font-medium text-sm">
                            {tableName}: {info.exists ? '✅' : '❌'} ({info.count} records)
                          </div>
                          {info.error && (
                            <div className="text-xs text-red-600">Error: {info.error}</div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                  
                  <details className="mt-2">
                    <summary className="cursor-pointer text-sm text-gray-600">
                      View Full Database Info
                    </summary>
                    <pre className="mt-2 p-2 bg-gray-100 rounded text-xs overflow-auto">
                      {JSON.stringify(databaseInfo, null, 2)}
                    </pre>
                  </details>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <Button
                onClick={() => window.open('/login', '_blank')}
                variant="outline"
              >
                Open Login Page
              </Button>
              <Button
                onClick={() => window.open('/dashboard', '_blank')}
                variant="outline"
              >
                Try Dashboard
              </Button>
              <Button
                onClick={() => window.location.reload()}
                variant="outline"
              >
                Refresh Page
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
