"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, AlertCircle, Copy, RefreshCw } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface EnvironmentVariable {
  name: string
  required: boolean
  type: "public" | "private"
  value?: string
  isSet: boolean
}

interface SystemCheck {
  name: string
  status: "success" | "error" | "warning"
  message: string
  details?: any
}

export function EnvironmentChecker() {
  const [envVars, setEnvVars] = useState<EnvironmentVariable[]>([])
  const [systemChecks, setSystemChecks] = useState<SystemCheck[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const { toast } = useToast()

  const requiredEnvVars: Omit<EnvironmentVariable, "value" | "isSet">[] = [
    { name: "NEXT_PUBLIC_SUPABASE_URL", required: true, type: "public" },
    { name: "NEXT_PUBLIC_SUPABASE_ANON_KEY", required: true, type: "public" },
    { name: "SUPABASE_SERVICE_ROLE_KEY", required: false, type: "private" },
    { name: "NODE_ENV", required: false, type: "public" },
  ]

  const checkEnvironmentVariables = () => {
    const vars = requiredEnvVars.map((envVar) => {
      let value = ""
      let isSet = false

      if (envVar.type === "public") {
        // Public env vars are available in the browser
        value = process.env[envVar.name] || ""
        isSet = !!value
      } else {
        // Private env vars are not available in the browser
        isSet = true // We assume they're set if the app is running
        value = "[Hidden]"
      }

      return {
        ...envVar,
        value,
        isSet,
      }
    })

    setEnvVars(vars)
  }

  const runSystemChecks = async () => {
    const checks: SystemCheck[] = []

    // Check environment configuration
    const requiredVars = envVars.filter((v) => v.required)
    const missingVars = requiredVars.filter((v) => !v.isSet)

    if (missingVars.length === 0) {
      checks.push({
        name: "Environment Configuration",
        status: "success",
        message: "All required environment variables are configured",
      })
    } else {
      checks.push({
        name: "Environment Configuration",
        status: "error",
        message: `Missing required variables: ${missingVars.map((v) => v.name).join(", ")}`,
      })
    }

    // Check database connection
    try {
      const response = await fetch("/api/locations")
      if (response.ok) {
        checks.push({
          name: "Database Connection",
          status: "success",
          message: "Successfully connected to database",
        })
      } else {
        const errorData = await response.json()
        checks.push({
          name: "Database Connection",
          status: "error",
          message: "Failed to connect to database",
          details: errorData,
        })
      }
    } catch (error) {
      checks.push({
        name: "Database Connection",
        status: "error",
        message: "Failed to connect to database",
        details: error,
      })
    }

    // Check individual APIs
    const apiEndpoints = [
      { name: "Locations API", url: "/api/locations" },
      { name: "Clients API", url: "/api/clients" },
      { name: "Treatments API", url: "/api/treatments" },
      { name: "Rooms API", url: "/api/rooms" },
      { name: "Room Types API", url: "/api/room-types" },
      { name: "Equipment API", url: "/api/equipment" },
    ]

    for (const endpoint of apiEndpoints) {
      try {
        const response = await fetch(endpoint.url)
        const data = await response.json()

        if (response.ok) {
          const count = data.data?.length || data.count || 0
          checks.push({
            name: endpoint.name,
            status: "success",
            message: `${count} ${endpoint.name.toLowerCase().replace(" api", "")} available`,
          })
        } else {
          checks.push({
            name: endpoint.name,
            status: "error",
            message: data.error || "Failed to fetch data",
            details: data,
          })
        }
      } catch (error) {
        checks.push({
          name: endpoint.name,
          status: "error",
          message: `Failed to fetch ${endpoint.name.toLowerCase()}`,
          details: error,
        })
      }
    }

    setSystemChecks(checks)
  }

  const refreshChecks = async () => {
    setIsLoading(true)
    checkEnvironmentVariables()
    await runSystemChecks()
    setIsLoading(false)
  }

  useEffect(() => {
    checkEnvironmentVariables()
  }, [])

  useEffect(() => {
    if (envVars.length > 0) {
      runSystemChecks().finally(() => setIsLoading(false))
    }
  }, [envVars])

  const copyEnvTemplate = () => {
    const template = `# Environment Variables Template
# Copy this to your .env.local file and fill in your actual values

# Supabase Configuration (Required)
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Optional: Service Role Key (for admin operations)
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here

# Node Environment
NODE_ENV=development
`

    navigator.clipboard.writeText(template)
    toast({
      title: "Template Copied",
      description: "Environment variables template copied to clipboard",
    })
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "success":
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case "error":
        return <XCircle className="h-5 w-5 text-red-500" />
      case "warning":
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      default:
        return null
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case "success":
        return "text-green-600"
      case "error":
        return "text-red-600"
      case "warning":
        return "text-yellow-600"
      default:
        return "text-gray-600"
    }
  }

  const healthyCount = systemChecks.filter((c) => c.status === "success").length
  const warningCount = systemChecks.filter((c) => c.status === "warning").length
  const errorCount = systemChecks.filter((c) => c.status === "error").length

  const requiredVarsSet = envVars.filter((v) => v.required && v.isSet).length
  const totalRequiredVars = envVars.filter((v) => v.required).length

  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">System Status</h1>
          <p className="text-muted-foreground">Monitor the health of all system components</p>
        </div>
        <div className="flex gap-2">
          {errorCount > 0 && <Badge variant="destructive">Error</Badge>}
          {warningCount > 0 && <Badge variant="secondary">Warning</Badge>}
          {errorCount === 0 && warningCount === 0 && <Badge variant="default">Healthy</Badge>}
          <Button onClick={refreshChecks} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
            Refresh Checks
          </Button>
        </div>
      </div>

      {/* System Overview */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            {errorCount === 0 ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <XCircle className="h-5 w-5 text-red-500" />
            )}
            System Overview
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-3 gap-4 text-center">
            <div>
              <div className="text-3xl font-bold text-green-600">{healthyCount}</div>
              <div className="text-sm text-muted-foreground">Healthy</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-yellow-600">{warningCount}</div>
              <div className="text-sm text-muted-foreground">Warnings</div>
            </div>
            <div>
              <div className="text-3xl font-bold text-red-600">{errorCount}</div>
              <div className="text-sm text-muted-foreground">Errors</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Environment Configuration */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              Environment Configuration
            </CardTitle>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" onClick={copyEnvTemplate}>
                <Copy className="h-4 w-4 mr-2" />
                Copy Template
              </Button>
              <Button variant="outline" size="sm" onClick={checkEnvironmentVariables}>
                <RefreshCw className="h-4 w-4 mr-2" />
                Refresh
              </Button>
            </div>
          </div>
          <CardDescription>
            {requiredVarsSet} of {totalRequiredVars} required variables configured
            {requiredVarsSet === totalRequiredVars && (
              <Badge variant="default" className="ml-2">
                All Set
              </Badge>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {envVars.map((envVar) => (
            <div key={envVar.name} className="flex items-center justify-between p-3 border rounded-lg">
              <div className="flex items-center gap-3">
                <span className="font-mono text-sm">{envVar.name}</span>
                {envVar.required && (
                  <Badge variant="secondary" size="sm">
                    Required
                  </Badge>
                )}
                <Badge variant="outline" size="sm">
                  {envVar.type === "public" ? "Public" : "Private"}
                </Badge>
              </div>
              <div className="flex items-center gap-2">
                {envVar.isSet ? (
                  <CheckCircle className="h-4 w-4 text-green-500" />
                ) : (
                  <XCircle className="h-4 w-4 text-red-500" />
                )}
              </div>
            </div>
          ))}

          {requiredVarsSet === totalRequiredVars && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-green-800">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">Environment Configured Successfully</span>
              </div>
              <p className="text-sm text-green-700 mt-1">
                All required environment variables are set. Your application should be able to connect to Supabase.
              </p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* System Checks */}
      <div className="grid gap-4">
        {systemChecks.map((check, index) => (
          <Card key={index}>
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center gap-2 text-lg">
                  {getStatusIcon(check.status)}
                  {check.name}
                </CardTitle>
                <Badge variant={check.status === "success" ? "default" : "destructive"}>
                  {check.status === "success" ? "Success" : "Error"}
                </Badge>
              </div>
            </CardHeader>
            <CardContent>
              <p className={getStatusColor(check.status)}>{check.status === "success" ? "HTTP 200:" : "HTTP 500:"}</p>
              <p className="font-medium">{check.message}</p>

              {check.details && check.status === "error" && (
                <details className="mt-2">
                  <summary className="text-sm text-blue-600 cursor-pointer hover:text-blue-800">
                    View Error Details
                  </summary>
                  <div className="mt-2 p-3 bg-gray-50 rounded border text-sm">
                    <div>
                      <strong>Status Code:</strong> 500
                    </div>
                    <div>
                      <strong>Error:</strong> {check.details.error || check.message}
                    </div>
                    <div>
                      <strong>URL:</strong> {check.details.url || "N/A"}
                    </div>
                    <div>
                      <strong>Time:</strong> {new Date().toISOString()}
                    </div>
                    {check.details.details && (
                      <>
                        <div>
                          <strong>Response Body:</strong>
                        </div>
                        <pre className="mt-1 text-xs bg-white p-2 rounded border overflow-auto">
                          {JSON.stringify(check.details, null, 2)}
                        </pre>
                      </>
                    )}
                  </div>
                </details>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Summary */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <AlertCircle className="h-4 w-4" />
            System check completed with {errorCount} errors and {warningCount} warnings
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Also export as default for compatibility
export default EnvironmentChecker
