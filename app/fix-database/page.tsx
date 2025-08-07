'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CheckCircle, XCircle, AlertCircle, Copy, Eye, EyeOff, ExternalLink, Database } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

interface EnvironmentCheck {
  key: string
  present: boolean
  valid: boolean
  value?: string
  error?: string
}

export default function FixDatabasePage() {
  const [envChecks, setEnvChecks] = useState<EnvironmentCheck[]>([])
  const [showValues, setShowValues] = useState(false)
  const [testResults, setTestResults] = useState<any>(null)
  const [isLoading, setIsLoading] = useState(false)
  
  // Form state for manual configuration
  const [formData, setFormData] = useState({
    supabaseUrl: '',
    supabaseAnonKey: '',
    supabaseServiceKey: ''
  })

  const checkEnvironment = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/debug/environment')
      const data = await response.json()
      setEnvChecks(data.checks || [])
      setTestResults(data.testResults)
    } catch (error) {
      console.error('Error checking environment:', error)
      // Fallback client-side check
      const checks: EnvironmentCheck[] = [
        {
          key: 'NEXT_PUBLIC_SUPABASE_URL',
          present: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
          valid: isValidUrl(process.env.NEXT_PUBLIC_SUPABASE_URL),
          value: process.env.NEXT_PUBLIC_SUPABASE_URL
        },
        {
          key: 'NEXT_PUBLIC_SUPABASE_ANON_KEY',
          present: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
          valid: isValidKey(process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY),
          value: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        }
      ]
      setEnvChecks(checks)
    } finally {
      setIsLoading(false)
    }
  }

  const isValidUrl = (url?: string): boolean => {
    if (!url) return false
    try {
      const parsed = new URL(url)
      return parsed.hostname.includes('supabase.co')
    } catch {
      return false
    }
  }

  const isValidKey = (key?: string): boolean => {
    return !!(key && key.length > 20)
  }

  const testConnection = async () => {
    setIsLoading(true)
    try {
      const response = await fetch('/api/debug/treatments')
      const data = await response.json()
      setTestResults(data)
      
      if (data.success) {
        toast({
          title: "Success!",
          description: "Database connection is working",
        })
      } else {
        toast({
          title: "Connection Failed",
          description: "Check the recommendations tab for next steps",
          variant: "destructive"
        })
      }
    } catch (error) {
      toast({
        title: "Test Failed",
        description: "Unable to run connection test",
        variant: "destructive"
      })
    } finally {
      setIsLoading(false)
    }
  }

  const copyEnvTemplate = () => {
    const template = `# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Optional: JWT Secret
SUPABASE_JWT_SECRET=your-jwt-secret-here`

    navigator.clipboard.writeText(template)
    toast({
      title: "Copied!",
      description: "Environment template copied to clipboard",
    })
  }

  const getStatusIcon = (present: boolean, valid: boolean) => {
    if (!present) return <XCircle className="h-5 w-5 text-red-500" />
    if (!valid) return <AlertCircle className="h-5 w-5 text-yellow-500" />
    return <CheckCircle className="h-5 w-5 text-green-500" />
  }

  const getStatusBadge = (present: boolean, valid: boolean) => {
    if (!present) return <Badge className="bg-red-100 text-red-800">MISSING</Badge>
    if (!valid) return <Badge className="bg-yellow-100 text-yellow-800">INVALID</Badge>
    return <Badge className="bg-green-100 text-green-800">VALID</Badge>
  }

  const maskValue = (value?: string) => {
    if (!value || !showValues) return '••••••••••••••••'
    return value
  }

  useEffect(() => {
    checkEnvironment()
  }, [])

  return (
    <div className="container mx-auto p-6 max-w-4xl">
      <div className="mb-8">
        <h1 className="text-3xl font-bold mb-2 flex items-center gap-2">
          <Database className="h-8 w-8" />
          Fix Database Connection
        </h1>
        <p className="text-gray-600">Diagnose and fix Supabase database connection issues</p>
      </div>

      <Tabs defaultValue="diagnosis" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="diagnosis">Diagnosis</TabsTrigger>
          <TabsTrigger value="setup">Setup Guide</TabsTrigger>
          <TabsTrigger value="manual">Manual Config</TabsTrigger>
          <TabsTrigger value="test">Test Connection</TabsTrigger>
        </TabsList>

        <TabsContent value="diagnosis" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                Environment Variables Check
                <div className="flex gap-2">
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => setShowValues(!showValues)}
                  >
                    {showValues ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    {showValues ? 'Hide' : 'Show'} Values
                  </Button>
                  <Button variant="outline" size="sm" onClick={checkEnvironment}>
                    Refresh
                  </Button>
                </div>
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {envChecks.map((check) => (
                  <div key={check.key} className="flex items-center justify-between p-3 border rounded">
                    <div className="flex items-center gap-3">
                      {getStatusIcon(check.present, check.valid)}
                      <div>
                        <p className="font-medium">{check.key}</p>
                        <p className="text-sm text-gray-600 font-mono">
                          {maskValue(check.value)}
                        </p>
                        {check.error && (
                          <p className="text-sm text-red-600">{check.error}</p>
                        )}
                      </div>
                    </div>
                    {getStatusBadge(check.present, check.valid)}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {testResults && (
            <Card>
              <CardHeader>
                <CardTitle>Connection Test Results</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    {testResults.success ? (
                      <CheckCircle className="h-5 w-5 text-green-500" />
                    ) : (
                      <XCircle className="h-5 w-5 text-red-500" />
                    )}
                    <span className="font-medium">
                      {testResults.success ? 'Connection Successful' : 'Connection Failed'}
                    </span>
                  </div>
                  <p className="text-sm text-gray-600">
                    {testResults.summary?.passed || 0} of {testResults.summary?.total || 0} tests passed
                  </p>
                </div>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="setup" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Step-by-Step Setup</CardTitle>
              <CardDescription>
                Follow these steps to configure your Supabase connection
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-start gap-3">
                  <Badge variant="outline">1</Badge>
                  <div>
                    <h4 className="font-medium">Create Supabase Project</h4>
                    <p className="text-sm text-gray-600 mb-2">
                      Sign up at supabase.com and create a new project
                    </p>
                    <Button variant="outline" size="sm" asChild>
                      <a href="https://supabase.com" target="_blank" rel="noopener noreferrer">
                        Visit Supabase <ExternalLink className="ml-1 h-3 w-3" />
                      </a>
                    </Button>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Badge variant="outline">2</Badge>
                  <div>
                    <h4 className="font-medium">Get Your Credentials</h4>
                    <p className="text-sm text-gray-600 mb-2">
                      Go to Settings → API in your Supabase dashboard
                    </p>
                    <ul className="text-sm text-gray-600 space-y-1">
                      <li>• Copy the Project URL</li>
                      <li>• Copy the anon/public key</li>
                      <li>• Copy the service_role key (optional but recommended)</li>
                    </ul>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Badge variant="outline">3</Badge>
                  <div>
                    <h4 className="font-medium">Create .env.local File</h4>
                    <p className="text-sm text-gray-600 mb-2">
                      Create this file in your project root directory
                    </p>
                    <div className="relative">
                      <pre className="bg-gray-50 p-3 rounded text-xs overflow-auto">
{`# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here`}
                      </pre>
                      <Button
                        variant="outline"
                        size="sm"
                        className="absolute top-2 right-2"
                        onClick={copyEnvTemplate}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Badge variant="outline">4</Badge>
                  <div>
                    <h4 className="font-medium">Restart Development Server</h4>
                    <p className="text-sm text-gray-600 mb-2">
                      Stop and restart your Next.js development server
                    </p>
                    <code className="bg-gray-100 px-2 py-1 rounded text-sm">npm run dev</code>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="manual" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Manual Configuration</CardTitle>
              <CardDescription>
                Manually enter your Supabase credentials to test the connection
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="supabaseUrl">Supabase URL</Label>
                  <Input
                    id="supabaseUrl"
                    placeholder="https://your-project-ref.supabase.co"
                    value={formData.supabaseUrl}
                    onChange={(e) => setFormData(prev => ({ ...prev, supabaseUrl: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="supabaseAnonKey">Anon Key</Label>
                  <Input
                    id="supabaseAnonKey"
                    placeholder="your-anon-key-here"
                    value={formData.supabaseAnonKey}
                    onChange={(e) => setFormData(prev => ({ ...prev, supabaseAnonKey: e.target.value }))}
                  />
                </div>
                <div>
                  <Label htmlFor="supabaseServiceKey">Service Role Key (Optional)</Label>
                  <Input
                    id="supabaseServiceKey"
                    placeholder="your-service-role-key-here"
                    value={formData.supabaseServiceKey}
                    onChange={(e) => setFormData(prev => ({ ...prev, supabaseServiceKey: e.target.value }))}
                  />
                </div>
              </div>
              
              <Alert>
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  This is for testing only. You still need to add these values to your .env.local file.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="test" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Connection Test</CardTitle>
              <CardDescription>
                Test your database connection and view detailed results
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Button onClick={testConnection} disabled={isLoading}>
                  {isLoading ? 'Testing...' : 'Test Connection'}
                </Button>
                
                {testResults && (
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div>
                        <p className="text-sm text-gray-600">Tests Passed</p>
                        <p className="text-2xl font-bold text-green-600">
                          {testResults.summary?.passed || 0}
                        </p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Total Tests</p>
                        <p className="text-2xl font-bold">{testResults.summary?.total || 0}</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Duration</p>
                        <p className="text-2xl font-bold">{testResults.summary?.duration || 0}ms</p>
                      </div>
                      <div>
                        <p className="text-sm text-gray-600">Status</p>
                        <p className="text-2xl font-bold">
                          {testResults.success ? '✅' : '❌'}
                        </p>
                      </div>
                    </div>
                    
                    {testResults.recommendations && testResults.recommendations.length > 0 && (
                      <div>
                        <h4 className="font-medium mb-2">Recommendations:</h4>
                        <div className="space-y-2">
                          {testResults.recommendations.map((rec: string, index: number) => (
                            <Alert key={index}>
                              <AlertCircle className="h-4 w-4" />
                              <AlertDescription>{rec}</AlertDescription>
                            </Alert>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
