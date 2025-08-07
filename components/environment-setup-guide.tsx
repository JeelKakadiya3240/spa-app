'use client'

import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { CheckCircle, XCircle, Copy, ExternalLink, AlertCircle } from 'lucide-react'
import { toast } from '@/hooks/use-toast'

export function EnvironmentSetupGuide() {
  const [copiedSection, setCopiedSection] = useState<string | null>(null)

  const copyToClipboard = (text: string, section: string) => {
    navigator.clipboard.writeText(text)
    setCopiedSection(section)
    toast({
      title: "Copied!",
      description: `${section} copied to clipboard`,
    })
    setTimeout(() => setCopiedSection(null), 2000)
  }

  const envTemplate = `# Supabase Configuration
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here

# Optional: JWT Secret (for advanced auth features)
SUPABASE_JWT_SECRET=your-jwt-secret-here`

  const setupSteps = [
    {
      title: "Create Supabase Project",
      description: "Sign up at supabase.com and create a new project",
      action: "Visit Supabase",
      link: "https://supabase.com"
    },
    {
      title: "Get Project URL",
      description: "Go to Settings > API and copy your Project URL",
      code: "NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co"
    },
    {
      title: "Get API Keys",
      description: "Copy both the anon/public key and service_role key",
      code: `NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key`
    },
    {
      title: "Create .env.local",
      description: "Create this file in your project root with all variables",
      code: envTemplate
    },
    {
      title: "Restart Development Server",
      description: "Stop and restart your Next.js development server",
      code: "npm run dev"
    }
  ]

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-orange-500" />
            Environment Setup Required
          </CardTitle>
          <CardDescription>
            Your Supabase environment variables are not configured correctly. Follow this guide to set them up.
          </CardDescription>
        </CardHeader>
      </Card>

      <Tabs defaultValue="quick-setup" className="space-y-4">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="quick-setup">Quick Setup</TabsTrigger>
          <TabsTrigger value="step-by-step">Step by Step</TabsTrigger>
          <TabsTrigger value="troubleshooting">Troubleshooting</TabsTrigger>
        </TabsList>

        <TabsContent value="quick-setup" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Environment Template</CardTitle>
              <CardDescription>
                Copy this template to your .env.local file and replace with your actual values
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="relative">
                <pre className="bg-gray-50 p-4 rounded-lg text-sm overflow-auto">
                  {envTemplate}
                </pre>
                <Button
                  variant="outline"
                  size="sm"
                  className="absolute top-2 right-2"
                  onClick={() => copyToClipboard(envTemplate, "Environment Template")}
                >
                  {copiedSection === "Environment Template" ? (
                    <CheckCircle className="h-4 w-4" />
                  ) : (
                    <Copy className="h-4 w-4" />
                  )}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              <strong>Important:</strong> Never commit your .env.local file to version control. 
              It should be listed in your .gitignore file.
            </AlertDescription>
          </Alert>
        </TabsContent>

        <TabsContent value="step-by-step" className="space-y-4">
          {setupSteps.map((step, index) => (
            <Card key={index}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Badge variant="outline">{index + 1}</Badge>
                  {step.title}
                </CardTitle>
                <CardDescription>{step.description}</CardDescription>
              </CardHeader>
              <CardContent>
                {step.link && (
                  <Button variant="outline" asChild>
                    <a href={step.link} target="_blank" rel="noopener noreferrer">
                      {step.action}
                      <ExternalLink className="ml-2 h-4 w-4" />
                    </a>
                  </Button>
                )}
                {step.code && (
                  <div className="relative mt-2">
                    <pre className="bg-gray-50 p-3 rounded text-sm overflow-auto">
                      {step.code}
                    </pre>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="absolute top-1 right-1"
                      onClick={() => copyToClipboard(step.code!, `Step ${index + 1}`)}
                    >
                      {copiedSection === `Step ${index + 1}` ? (
                        <CheckCircle className="h-4 w-4" />
                      ) : (
                        <Copy className="h-4 w-4" />
                      )}
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="troubleshooting" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Common Issues</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <h4 className="font-medium mb-2">JSON Parse Error</h4>
                <p className="text-sm text-gray-600 mb-2">
                  If you see "Unexpected token 'I', Invalid re..." error:
                </p>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Check that your SUPABASE_URL is correct and starts with https://</li>
                  <li>• Verify your API keys don't have extra spaces or characters</li>
                  <li>• Make sure you're using the correct project URL</li>
                </ul>
              </div>

              <div>
                <h4 className="font-medium mb-2">Environment Variables Not Loading</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Restart your development server after creating .env.local</li>
                  <li>• Check that .env.local is in your project root directory</li>
                  <li>• Ensure variable names are exactly as shown (case-sensitive)</li>
                </ul>
              </div>

              <div>
                <h4 className="font-medium mb-2">Database Connection Failed</h4>
                <ul className="text-sm space-y-1 ml-4">
                  <li>• Verify your Supabase project is active and not paused</li>
                  <li>• Check that you have the correct service role key</li>
                  <li>• Ensure your database has the required tables set up</li>
                </ul>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Need Help?</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <Button variant="outline" asChild>
                  <a href="https://supabase.com/docs" target="_blank" rel="noopener noreferrer">
                    Supabase Docs
                    <ExternalLink className="ml-2 h-4 w-4" />
                  </a>
                </Button>
                <Button variant="outline" asChild>
                  <a href="/system-status">
                    Check System Status
                  </a>
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  )
}
