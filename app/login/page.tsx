'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Loader2, AlertCircle, Zap } from 'lucide-react'
import { signIn } from '@/lib/auth'
import { isDevelopmentMode, isV0Environment } from '@/lib/dev-mode'

export default function LoginPage() {
  const [email, setEmail] = useState('admin@jsospa.com')
  const [password, setPassword] = useState('password123')
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  
  const router = useRouter()
  const searchParams = useSearchParams()
  const redirectTo = searchParams.get('redirect') || '/dashboard'
  
  const devMode = isDevelopmentMode()
  const v0Mode = isV0Environment()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError(null)

    try {
      console.log('🔐 Attempting login with:', { email, devMode, v0Mode })
      
      const result = await signIn(email, password)
      
      console.log('🔐 Login result:', result)
      
      if (result.success) {
        console.log('✅ Login successful, redirecting to:', redirectTo)
        router.push(redirectTo)
      } else {
        setError(result.error || 'Login failed')
      }
    } catch (error) {
      console.error('❌ Login error:', error)
      setError('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        {devMode && (
          <div className="text-center">
            <Badge variant="secondary" className="bg-yellow-100 text-yellow-800 border-yellow-300">
              {v0Mode ? (
                <>
                  <Zap className="h-3 w-3 mr-1" />
                  V0 Mock Mode Active
                </>
              ) : (
                <>
                  <Zap className="h-3 w-3 mr-1" />
                  Development Mode Active
                </>
              )}
            </Badge>
          </div>
        )}

        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">Sign in to your account</CardTitle>
            <CardDescription className="text-center">
              {devMode ? 
                'Mock authentication enabled - use any test account below' :
                'Enter your email and password to access the spa management system'
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}
              
              <div className="space-y-2">
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="admin@jsospa.com"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  name="password"
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="password123"
                />
              </div>

              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </Button>
            </form>

            {devMode && (
              <div className="mt-6 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <h3 className="text-sm font-medium text-yellow-800 mb-2">Test Accounts:</h3>
                <div className="space-y-1 text-xs text-yellow-700">
                  <div>👑 admin@jsospa.com / password123</div>
                  <div>👔 manager@jsospa.com / password123</div>
                  <div>👤 staff@jsospa.com / password123</div>
                  <div>🧑‍💼 client@jsospa.com / password123</div>
                </div>
              </div>
            )}

            <div className="mt-6 text-center">
              <Button
                variant="link"
                onClick={() => router.push('/session-tester')}
                className="text-sm"
              >
                Need help? Try the Session Tester
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
