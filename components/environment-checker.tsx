"use client"

import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, XCircle, Copy, RefreshCw } from "lucide-react"
import { toast } from "@/hooks/use-toast"

interface EnvVar {
  name: string
  required: boolean
  type: "public" | "server"
  isSet: boolean
  value?: string
}

export function EnvironmentChecker() {
  const [isRefreshing, setIsRefreshing] = useState(false)

  const envVars: EnvVar[] = [
    {
      name: "NEXT_PUBLIC_SUPABASE_URL",
      required: true,
      type: "public",
      isSet: !!process.env.NEXT_PUBLIC_SUPABASE_URL,
      value: process.env.NEXT_PUBLIC_SUPABASE_URL
        ? `${process.env.NEXT_PUBLIC_SUPABASE_URL.substring(0, 30)}...`
        : undefined,
    },
    {
      name: "NEXT_PUBLIC_SUPABASE_ANON_KEY",
      required: true,
      type: "public",
      isSet: !!process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
      value: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY
        ? `${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY.substring(0, 30)}...`
        : undefined,
    },
    {
      name: "NODE_ENV",
      required: false,
      type: "public",
      isSet: !!process.env.NODE_ENV,
      value: process.env.NODE_ENV,
    },
  ]

  const requiredVars = envVars.filter((v) => v.required)
  const configuredCount = requiredVars.filter((v) => v.isSet).length
  const allConfigured = configuredCount === requiredVars.length

  const copyTemplate = () => {
    const template = `# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=your_supabase_project_url_here
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key_here

# Server-side variables (already configured)
SUPABASE_URL=your_supabase_project_url_here
SUPABASE_ANON_KEY=your_supabase_anon_key_here
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key_here`

    navigator.clipboard.writeText(template)
    toast({
      title: "Template Copied!",
      description: "Environment variable template copied to clipboard",
    })
  }

  const refresh = () => {
    setIsRefreshing(true)
    setTimeout(() => {
      setIsRefreshing(false)
      window.location.reload()
    }, 1000)
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            {allConfigured ? (
              <CheckCircle className="h-5 w-5 text-green-500" />
            ) : (
              <XCircle className="h-5 w-5 text-red-500" />
            )}
            Environment Configuration
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={copyTemplate}>
              <Copy className="h-4 w-4 mr-2" />
              Copy Template
            </Button>
            <Button variant="outline" size="sm" onClick={refresh} disabled={isRefreshing}>
              <RefreshCw className={`h-4 w-4 mr-2 ${isRefreshing ? "animate-spin" : ""}`} />
              Refresh
            </Button>
          </div>
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              {configuredCount} of {requiredVars.length} required variables configured
            </span>
            {allConfigured ? (
              <Badge className="bg-green-100 text-green-800 hover:bg-green-100">All Set</Badge>
            ) : (
              <Badge variant="destructive">Missing</Badge>
            )}
          </div>

          <div className="space-y-3">
            {envVars.map((envVar, index) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <span className="font-mono text-sm">{envVar.name}</span>
                  {envVar.required && <Badge variant="outline">Required</Badge>}
                  <Badge variant="secondary">{envVar.type === "public" ? "Public" : "Server"}</Badge>
                </div>
                <div className="flex items-center gap-2">
                  {envVar.isSet ? (
                    <>
                      <CheckCircle className="h-4 w-4 text-green-500" />
                      {envVar.value && <span className="text-xs text-muted-foreground">{envVar.value}</span>}
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-red-500" />
                      <span className="text-xs text-red-600">Not set</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>

          {allConfigured ? (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-2 text-green-800">
                <CheckCircle className="h-5 w-5" />
                <span className="font-medium">Environment Configured Successfully</span>
              </div>
              <p className="text-sm text-green-700 mt-1">
                All required environment variables are set. Your application should be able to connect to Supabase.
              </p>
            </div>
          ) : (
            <div className="p-4 bg-red-50 border border-red-200 rounded-lg">
              <div className="flex items-center gap-2 text-red-800">
                <XCircle className="h-5 w-5" />
                <span className="font-medium">Configuration Required</span>
              </div>
              <div className="text-sm text-red-700 mt-2 space-y-1">
                <p>To fix this:</p>
                <ol className="list-decimal list-inside space-y-1 ml-2">
                  <li>Click "Copy Template" above</li>
                  <li>Update your .env.local file with your Supabase credentials</li>
                  <li>Restart your development server</li>
                  <li>Click "Refresh" to check again</li>
                </ol>
              </div>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
