"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { createClient } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import {
  Loader2,
  Calendar,
  Users,
  MapPin,
  Stethoscope,
  Star,
  ArrowRight,
  CheckCircle,
  SpadeIcon as Spa,
} from "lucide-react"

export default function HomePage() {
  const [loading, setLoading] = useState(true)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    const checkAuth = async () => {
      try {
        console.log("🔍 [HOME] Checking authentication status...")

        const {
          data: { session },
          error,
        } = await supabase.auth.getSession()

        if (error) {
          console.error("❌ [HOME] Session error:", error)
          router.push("/login")
          return
        }

        if (session) {
          console.log("✅ [HOME] User authenticated, redirecting to dashboard")
          router.push("/dashboard")
        } else {
          console.log("🔍 [HOME] No session found, redirecting to login")
          router.push("/login")
        }
      } catch (err) {
        console.error("❌ [HOME] Unexpected error:", err)
        router.push("/login")
      } finally {
        setLoading(false)
      }
    }

    checkAuth()
  }, [router, supabase])

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="flex flex-col items-center space-y-4">
          <div className="flex items-center space-x-2">
            <Spa className="h-8 w-8 text-blue-600" />
            <span className="text-2xl font-bold text-gray-900">JSO Spa</span>
          </div>
          <Loader2 className="h-6 w-6 animate-spin text-blue-600" />
          <p className="text-sm text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (isAuthenticated) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100">
        <div className="text-center">
          <CheckCircle className="h-12 w-12 text-green-600 mx-auto mb-4" />
          <h2 className="text-xl font-semibold mb-2">Redirecting to Dashboard</h2>
          <p className="text-gray-600">Please wait while we redirect you...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center">
              <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
                <span className="text-white font-bold text-lg">JSO</span>
              </div>
              <h1 className="text-2xl font-bold text-gray-900">JSO Spa Management</h1>
            </div>
            <div className="flex items-center space-x-4">
              <Button variant="outline" onClick={() => router.push("/login")}>
                Sign In
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <Badge variant="secondary" className="mb-4">
            Professional Spa Management System
          </Badge>
          <h1 className="text-4xl md:text-6xl font-bold text-gray-900 mb-6">
            Streamline Your
            <span className="text-indigo-600 block">Spa Operations</span>
          </h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Comprehensive management solution for modern spas. Handle appointments, staff, treatments, and locations all
            in one powerful platform.
          </p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center">
            <Button size="lg" onClick={() => router.push("/login")}>
              Get Started
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <Button size="lg" variant="outline">
              Learn More
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16">
            <h2 className="text-3xl md:text-4xl font-bold text-gray-900 mb-4">Everything You Need</h2>
            <p className="text-xl text-gray-600 max-w-2xl mx-auto">
              Powerful features designed specifically for spa and wellness businesses
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-8">
            <Card className="text-center">
              <CardHeader>
                <Calendar className="h-12 w-12 text-indigo-600 mx-auto mb-4" />
                <CardTitle>Appointment Management</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Schedule and manage appointments across multiple locations with real-time availability.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <Users className="h-12 w-12 text-indigo-600 mx-auto mb-4" />
                <CardTitle>Staff Management</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Organize your team with role-based access, location assignments, and performance tracking.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <MapPin className="h-12 w-12 text-indigo-600 mx-auto mb-4" />
                <CardTitle>Multi-Location</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Manage multiple spa locations from a single dashboard with location-specific settings.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="text-center">
              <CardHeader>
                <Stethoscope className="h-12 w-12 text-indigo-600 mx-auto mb-4" />
                <CardTitle>Treatment Catalog</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription>
                  Comprehensive treatment management with pricing, duration, and category organization.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="bg-white p-8 rounded-2xl shadow-xl max-w-2xl mx-auto text-center">
            <Star className="h-12 w-12 text-yellow-500 mx-auto mb-4" />
            <h3 className="text-2xl font-bold text-gray-900 mb-4">Ready to Get Started?</h3>
            <p className="text-gray-600 mb-6">Join hundreds of spa businesses already using our platform.</p>
            <Button size="lg" className="w-full" onClick={() => router.push("/login")}>
              Access Your Dashboard
              <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
            <p className="text-sm text-gray-500 mt-4">Contact your administrator for account access</p>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <div className="flex items-center justify-center mb-4">
              <div className="w-10 h-10 bg-indigo-600 rounded-lg flex items-center justify-center mr-3">
                <span className="text-white font-bold text-lg">JSO</span>
              </div>
              <span className="text-xl font-bold">JSO Spa Management</span>
            </div>
            <p className="text-gray-400 mb-4">Professional spa management made simple.</p>
            <p className="text-sm text-gray-500">© 2024 JSO Spa Management. All rights reserved.</p>
          </div>
        </div>
      </footer>
    </div>
  )
}
