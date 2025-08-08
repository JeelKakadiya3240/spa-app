'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Eye, EyeOff, CheckCircle, AlertCircle } from 'lucide-react'
import Link from 'next/link'

interface LoginResponse {
  success: boolean
  user?: any
  error?: string
}

export default function LoginPage() {
  const [email, setEmail] = useState('admin@jsospa.com')
  const [password, setPassword] = useState('password123')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null)
  const [redirecting, setRedirecting] = useState(false)
  const [checkingAuth, setCheckingAuth] = useState(true)
  const router = useRouter()
  const searchParams = useSearchParams()

  const redirectTo = searchParams.get('redirect') || '/dashboard'

  useEffect(() => {
    // Check if user is already logged in
    const checkExistingAuth = () => {
      try {
        const userData = localStorage.getItem('spa_user')
        if (userData) {
          const user = JSON.parse(userData)
          if (user && user.id) {
            console.log('User already logged in, redirecting...')
            window.location.href = redirectTo
            return
          }
        }
      } catch (error) {
        console.error('Error checking existing auth:', error)
        localStorage.removeItem('spa_user')
      }
      setCheckingAuth(false)
    }

    checkExistingAuth()
  }, [redirectTo])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setMessage(null)
    setRedirecting(false)

    try {
      console.log('🔐 Starting login process...')
      
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      const data: LoginResponse = await response.json()
      console.log('Login response:', data)

      if (data.success && data.user) {
        console.log('✅ Login successful, storing user data...')
        
        // Store user data in localStorage
        localStorage.setItem('spa_user', JSON.stringify(data.user))
        localStorage.setItem('spa_session', JSON.stringify({
          user_id: data.user.id,
          email: data.user.email,
          role: data.user.role,
          login_time: new Date().toISOString()
        }))
        
        setMessage({ type: 'success', text: 'Login successful! Redirecting...' })
        setRedirecting(true)
        
        // Use setTimeout to ensure the success message is visible, then redirect
        setTimeout(() => {
          console.log('🔄 Redirecting to:', redirectTo)
          window.location.href = redirectTo
        }, 1500)
        
      } else {
        console.error('❌ Login failed:', data.error)
        setMessage({ 
          type: 'error', 
          text: data.error || 'Login failed. Please check your credentials.' 
        })
      }
    } catch (error) {
      console.error('❌ Login error:', error)
      setMessage({ 
        type: 'error', 
        text: 'Network error. Please try again.' 
      })
    } finally {
      setLoading(false)
    }
  }

  // Show loading while checking existing auth
  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Checking authentication...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-md w-full space-y-8">
        <div className="text-center">
          <h2 className="mt-6 text-3xl font-extrabold text-gray-900">
            Sign in to your account
          </h2>
          <p className="mt-2 text-sm text-gray-600">
            JSO Spa Management System
          </p>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Welcome Back</CardTitle>
            <CardDescription>
              Enter your credentials to access the spa management system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              <div>
                <Label htmlFor="email">Email address</Label>
                <Input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1"
                  disabled={loading || redirecting}
                />
              </div>

              <div>
                <Label htmlFor="password">Password</Label>
                <div className="relative mt-1">
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={loading || redirecting}
                  />
                  <button
                    type="button"
                    className="absolute inset-y-0 right-0 pr-3 flex items-center"
                    onClick={() => setShowPassword(!showPassword)}
                    disabled={loading || redirecting}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4 text-gray-400" />
                    ) : (
                      <Eye className="h-4 w-4 text-gray-400" />
                    )}
                  </button>
                </div>
              </div>

              {message && (
                <Alert className={message.type === 'error' ? 'border-red-200 bg-red-50' : 'border-green-200 bg-green-50'}>
                  {message.type === 'error' ? (
                    <AlertCircle className="h-4 w-4 text-red-600" />
                  ) : (
                    <CheckCircle className="h-4 w-4 text-green-600" />
                  )}
                  <AlertDescription className={message.type === 'error' ? 'text-red-800' : 'text-green-800'}>
                    {message.text}
                  </AlertDescription>
                </Alert>
              )}

              <Button
                type="submit"
                className="w-full"
                disabled={loading || redirecting}
              >
                {redirecting ? (
                  <>
                    <CheckCircle className="h-4 w-4 mr-2" />
                    Redirecting...
                  </>
                ) : loading ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Signing in...
                  </>
                ) : (
                  'Sign in'
                )}
              </Button>
            </form>

            <div className="mt-6 text-center text-sm text-gray-500">
              <div className="border-t pt-4">
                <p className="mb-2">Need help?</p>
                <div className="space-y-1">
                  <Link 
                    href="/debug-login" 
                    className="text-blue-600 hover:text-blue-500 block"
                  >
                    Debug Authentication Issues
                  </Link>
                  <button 
                    type="button"
                    onClick={() => {
                      setEmail('admin@jsospa.com')
                      setPassword('password123')
                    }}
                    className="text-blue-600 hover:text-blue-500"
                    disabled={loading || redirecting}
                  >
                    Use Sample Credentials
                  </button>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Sample Credentials Info */}
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <h3 className="text-sm font-medium text-blue-900 mb-2">Demo Credentials</h3>
            <div className="text-sm text-blue-800 space-y-1">
              <div><strong>Admin:</strong> admin@jsospa.com / password123</div>
              <div><strong>Manager:</strong> manager@jsospa.com / password123</div>
              <div><strong>Staff:</strong> staff@jsospa.com / password123</div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
