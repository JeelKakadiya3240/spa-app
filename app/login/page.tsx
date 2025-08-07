"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { Eye, EyeOff, LogIn, Loader2, User, Lock, AlertCircle, CheckCircle } from 'lucide-react'

// Demo credentials
const DEMO_CREDENTIALS = [
  {
    email: "admin@jsospa.com",
    password: "admin123",
    role: "Admin",
    description: "Full system access"
  },
  {
    email: "manager@jsospa.com", 
    password: "manager123",
    role: "Manager",
    description: "Location management"
  },
  {
    email: "staff@jsospa.com",
    password: "staff123", 
    role: "Staff",
    description: "Basic access"
  }
]

// Cookie helper functions
function setCookie(name: string, value: string, days: number = 7) {
  const expires = new Date()
  expires.setTime(expires.getTime() + (days * 24 * 60 * 60 * 1000))
  document.cookie = `${name}=${value};expires=${expires.toUTCString()};path=/;SameSite=Lax`
}

function getCookie(name: string): string | null {
  if (typeof document === 'undefined') return null
  
  const nameEQ = name + "="
  const ca = document.cookie.split(';')
  for (let i = 0; i < ca.length; i++) {
    let c = ca[i]
    while (c.charAt(0) === ' ') c = c.substring(1, c.length)
    if (c.indexOf(nameEQ) === 0) return c.substring(nameEQ.length, c.length)
  }
  return null
}

export default function LoginPage() {
  const router = useRouter()
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [showPassword, setShowPassword] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [checkingAuth, setCheckingAuth] = useState(true)

  // Check if user is already authenticated
  useEffect(() => {
    const checkAuth = () => {
      console.log("🔍 [LOGIN] Checking authentication status...")
      
      const authToken = getCookie('auth-token')
      console.log("🔍 [LOGIN] Auth token from cookie:", authToken)
      
      if (authToken === 'authenticated') {
        console.log("✅ [LOGIN] User already authenticated, redirecting...")
        window.location.href = '/dashboard'
        return
      }
      
      console.log("ℹ️ [LOGIN] User not authenticated, showing login form")
      setCheckingAuth(false)
    }

    // Small delay to prevent flash
    const timer = setTimeout(checkAuth, 100)
    return () => clearTimeout(timer)
  }, [])

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")

    try {
      console.log("🔍 [LOGIN] Attempting login with:", email)
      
      // Simulate API delay
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Check credentials
      const validCredential = DEMO_CREDENTIALS.find(
        cred => cred.email === email && cred.password === password
      )

      if (!validCredential) {
        throw new Error("Invalid email or password")
      }

      console.log("✅ [LOGIN] Login successful for:", validCredential.role)

      // Set authentication cookie
      setCookie('auth-token', 'authenticated', 7)
      setCookie('user-email', email, 7)
      setCookie('user-role', validCredential.role, 7)

      console.log("✅ [LOGIN] Auth cookies set, redirecting to dashboard...")
      
      // Force page reload to ensure middleware picks up the cookie
      window.location.href = '/dashboard'
      
    } catch (error) {
      console.error("❌ [LOGIN] Login failed:", error)
      setError(error instanceof Error ? error.message : "Login failed")
    } finally {
      setIsLoading(false)
    }
  }

  const fillCredentials = (credential: typeof DEMO_CREDENTIALS[0]) => {
    setEmail(credential.email)
    setPassword(credential.password)
    setError("")
  }

  if (checkingAuth) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <Card className="w-full max-w-md">
          <CardContent className="flex items-center justify-center p-8">
            <div className="flex items-center gap-3">
              <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
              <span className="text-lg">Checking authentication...</span>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 p-4">
      <Card className="w-full max-w-md shadow-xl">
        <CardHeader className="space-y-1 text-center">
          <div className="flex items-center justify-center mb-4">
            <div className="bg-blue-600 p-3 rounded-full">
              <LogIn className="h-8 w-8 text-white" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold">Welcome Back</CardTitle>
          <CardDescription>
            Sign in to your JSO Spa Management account
          </CardDescription>
        </CardHeader>
        
        <CardContent className="space-y-6">
          {/* Demo Credentials */}
          <div className="space-y-3">
            <Label className="text-sm font-medium text-gray-700">Demo Credentials (Click to fill)</Label>
            <div className="grid gap-2">
              {DEMO_CREDENTIALS.map((cred, index) => (
                <Button
                  key={index}
                  variant="outline"
                  size="sm"
                  onClick={() => fillCredentials(cred)}
                  className="justify-start h-auto p-3 hover:bg-blue-50"
                >
                  <div className="flex items-center justify-between w-full">
                    <div className="text-left">
                      <div className="font-medium text-sm">{cred.email}</div>
                      <div className="text-xs text-gray-500">{cred.description}</div>
                    </div>
                    <Badge variant="secondary" className="ml-2">
                      {cred.role}
                    </Badge>
                  </div>
                </Button>
              ))}
            </div>
          </div>

          <Separator />

          {/* Login Form */}
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <div className="relative">
                <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="email"
                  type="email"
                  placeholder="Enter your email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="pl-10"
                  required
                />
              </div>
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                <Input
                  id="password"
                  type={showPassword ? "text" : "password"}
                  placeholder="Enter your password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="pl-10 pr-10"
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                  onClick={() => setShowPassword(!showPassword)}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4 text-gray-400" />
                  ) : (
                    <Eye className="h-4 w-4 text-gray-400" />
                  )}
                </Button>
              </div>
            </div>

            {error && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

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
                <>
                  <LogIn className="mr-2 h-4 w-4" />
                  Sign In
                </>
              )}
            </Button>
          </form>

          {/* Success Message */}
          {email && password && !error && !isLoading && (
            <Alert className="border-green-200 bg-green-50">
              <CheckCircle className="h-4 w-4 text-green-600" />
              <AlertDescription className="text-green-800">
                Ready to sign in! Click the button above.
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
