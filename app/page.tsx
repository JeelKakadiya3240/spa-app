"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Loader2, Building2, Users, Calendar, Stethoscope, BarChart3, Settings } from "lucide-react"

export default function HomePage() {
  const [isLoading, setIsLoading] = useState(true)
  const [user, setUser] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log("🔍 [HOME] Checking authentication status...")
        const supabase = createClient()

        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        if (error) {
          console.error("🔍 [HOME] Auth error:", error)
        }

        if (session?.user) {
          console.log("🔍 [HOME] User found, redirecting to dashboard")
          setUser(session.user)
          router.push("/dashboard")
        } else {
          console.log("🔍 [HOME] No session found, redirecting to login")
          router.push("/login")
        }
      } catch (error) {
        console.error("🔍 [HOME] Error checking auth:", error)
        router.push("/login")
      } finally {
        setIsLoading(false)
      }
    }

    checkAuth()
  }, [router])

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      <div className="container mx-auto px-4 py-16">
        {/* Header */}
        <div className="text-center mb-16">
          <div className="flex items-center justify-center mb-6">
            <div className="w-16 h-16 bg-blue-600 rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white font-bold text-2xl">JSO</span>
            </div>
          </div>
          <h1 className="text-4xl font-bold text-gray-900 mb-4">JSO Spa Management System</h1>
          <p className="text-xl text-gray-600 max-w-2xl mx-auto">
            Comprehensive spa management solution for appointments, treatments, staff, and analytics
          </p>
          <Badge variant="secondary" className="mt-4">
            Version 2.0
          </Badge>
        </div>

        {/* Features Grid */}
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-16">
          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Building2 className="h-8 w-8 text-blue-600 mb-2" />
              <CardTitle>Multi-Location Management</CardTitle>
              <CardDescription>Manage multiple spa locations with centralized control</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Users className="h-8 w-8 text-green-600 mb-2" />
              <CardTitle>Staff & Client Management</CardTitle>
              <CardDescription>Complete user profiles, roles, and client relationship management</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Calendar className="h-8 w-8 text-purple-600 mb-2" />
              <CardTitle>Advanced Booking System</CardTitle>
              <CardDescription>Room availability, equipment requirements, and conflict resolution</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Stethoscope className="h-8 w-8 text-red-600 mb-2" />
              <CardTitle>Treatment Management</CardTitle>
              <CardDescription>Comprehensive treatment catalog with add-ons and packages</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <BarChart3 className="h-8 w-8 text-orange-600 mb-2" />
              <CardTitle>Analytics & Reporting</CardTitle>
              <CardDescription>Business insights, performance metrics, and detailed reports</CardDescription>
            </CardHeader>
          </Card>

          <Card className="hover:shadow-lg transition-shadow">
            <CardHeader>
              <Settings className="h-8 w-8 text-gray-600 mb-2" />
              <CardTitle>System Administration</CardTitle>
              <CardDescription>Complete system configuration and management tools</CardDescription>
            </CardHeader>
          </Card>
        </div>

        {/* CTA Section */}
        <div className="text-center">
          <Card className="max-w-md mx-auto">
            <CardHeader>
              <CardTitle>Get Started</CardTitle>
              <CardDescription>Access the spa management dashboard</CardDescription>
            </CardHeader>
            <CardContent>
              <Button onClick={() => router.push("/login")} className="w-full" size="lg">
                Sign In to Dashboard
              </Button>
              <div className="mt-4 text-sm text-gray-600">
                <p className="font-medium">Demo Credentials:</p>
                <p>admin@jsospa.com / admin123</p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
