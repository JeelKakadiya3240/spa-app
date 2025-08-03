"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, AlertTriangle, RefreshCw, Copy } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface EnvCheck {
  name: string
  value: string | undefined
  isRequired: boolean
  isPublic: boolean
}

export function EnvironmentChecker() {
  const [envChecks, setEnvChecks] = useState<EnvCheck[]>([])
  const [isLoading, setIsLoading] = useState(false)

  const checkEnvironment = () => {
    setIsLoading(true)

    const checks: EnvCheck[] = [
      {
        name: "NEXT_PUBLIC_SUPABASE_URL",
        value: process.env.NEXT_PUBLIC_SUPABASE_URL,
        isRequired: true,
        isPublic: true,
      },
      {
        name: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
        value: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        isRequired: true,
        isPublic: true,
      },
      {
        name: "NODE_ENV",
        value: process.env.NODE_ENV,
        isRequired: false,
        isPublic: true,
      },
    ]

    setEnvChecks(checks)
    setIsLoading(false)
  }

  const copyEnvTemplate = () => {
    const template = `# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://evsuwyftxavwbbrpjeqv.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV2c3V3eWZ0eGF2d2JicnBqZXF2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEzMjgwNDAsImV4cCI6MjA2NjkwNDA0MH0.1-VJI4Oobse7qxgV4dDlCngXwGZVG9yOjAH0KgPtdvs

# Server-side keys
SUPABASE_URL=https://evsuwyftxavwbbrpjeqv.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV2c3V3eWZ0eGF2d2JicnBqZXF2Iiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc1MTMyODA0MCwiZXhwIjoyMDY2OTA0MDQwfQ.RgHAeyPuQtGFp4P0IWg7UrCOPMOpQ6-cJCJloAsupN8
SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImV2c3V3eWZ0eGF2d2JicnBqZXF2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTEzMjgwNDAsImV4cCI6MjA2NjkwNDA0MH0.1-VJI4Oobse7qxgV4dDlCngXwGZVG9yOjAH0KgPtdvs

# JWT Secret (get this from Supabase Dashboard > Settings > API)
SUPABASE_JWT_SECRET=your-jwt-secret-here

# Database Configuration (for direct connections)
POSTGRES_URL=postgresql://postgres.evsuwyftxavwbbrpjeqv:your-password@aws-0-us-west-1.pooler.supabase.com:6543/postgres
POSTGRES_PRISMA_URL=postgresql://postgres.evsuwyftxavwbbrpjeqv:your-password@aws-0-us-west-1.pooler.supabase.com:6543/postgres?pgbouncer=true&connect_timeout=15
POSTGRES_URL_NON_POOLING=postgresql://postgres.evsuwyftxavwbbrpjeqv:your-password@aws-0-us-west-1.pooler.supabase.com:5432/postgres
POSTGRES_USER=postgres.evsuwyftxavwbbrpjeqv
POSTGRES_HOST=aws-0-us-west-1.pooler.supabase.com
POSTGRES_PASSWORD=your-password-here
POSTGRES_DATABASE=postgres

# Custom Configuration
CUSTOM_KEY=your-custom-value`

    navigator.clipboard.writeText(template)
    toast({
      title: "Environment Template Copied",
      description: "Paste this into your .env.local file and restart your dev server",
    })
  }

  useEffect(() => {
    checkEnvironment()
  }, [])

  const requiredMissing = envChecks.filter((check) => check.isRequired && !check.value).length
  const totalRequired = envChecks.filter((check) => check.isRequired).length

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {requiredMissing === 0 ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <XCircle className="h-5 w-5 text-red-500" />
            )}
            Environment Configuration
          </div>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={copyEnvTemplate}>
              <Copy className="h-4 w-4 mr-2" />
              Copy Template
            </Button>
            <Button variant="outline" size="sm" onClick={checkEnvironment} disabled={isLoading}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {totalRequired - requiredMissing} of {totalRequired} required variables configured
            </span>
            {requiredMissing === 0 ? (
              <Badge className="bg-green-100 text-green-800">All Set</Badge>
            ) : (
              <Badge variant="destructive">{requiredMissing} Missing</Badge>
            )}
          </div>

          <div className="space-y-2">
            {envChecks.map((check, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm">{check.name}</span>
                  {check.isRequired && (
                    <Badge variant="outline" className="text-xs">
                      Required
                    </Badge>
                  )}
                  {check.isPublic && (
                    <Badge variant="secondary" className="text-xs">
                      Public
                    </Badge>
                  )}
                </div>
                <div className="flex items-center gap-2">
                  {check.value ? (
                    <>
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      <span className="text-xs text-muted-foreground">
                        {check.value.length > 20 ? `${check.value.substring(0, 20)}...` : check.value}
                      </span>
                    </>
                  ) : (
                    <>
                      {check.isRequired ? (
                        <XCircle className="h-4 w-4 text-red-500" />
                      ) : (
                        <AlertTriangle className="h-4 w-4 text-yellow-500" />
                      )}
                      <span className="text-xs text-red-600">Not set</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {requiredMissing > 0 && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-start gap-3">
                <XCircle className="h-5 w-5 text-red-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="font-medium text-red-800">Environment Setup Required</h4>
                  <p className="text-sm text-red-700 mt-1">
                    Please configure the missing environment variables in your{" "}
                    <code className="bg-red-100 px-1 rounded">.env.local</code> file. The application cannot connect to
                    Supabase without these variables.
                  </p>
                  <div className="mt-3 space-y-1 text-sm text-red-600">
                    <p>
                      <strong>Step 1:</strong> Click "Copy Template" above
                    </p>
                    <p>
                      <strong>Step 2:</strong> Paste the content into your .env.local file
                    </p>
                    <p>
                      <strong>Step 3:</strong> Replace placeholder values with your actual credentials
                    </p>
                    <p>
                      <strong>Step 4:</strong> Restart your development server (Ctrl+C then npm run dev)
                    </p>
                    <p>
                      <strong>Step 5:</strong> Refresh this page to verify the configuration
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {requiredMissing === 0 && (
            <div className="mt-4 p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-start gap-3">
                <CheckCircle className="h-5 w-5 text-green-500 mt-0.5 flex-shrink-0" />
                <div className="flex-1">
                  <h4 className="font-medium text-green-800">Environment Configured Successfully</h4>
                  <p className="text-sm text-green-700 mt-1">
                    All required environment variables are set. Your application should be able to connect to Supabase.
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
