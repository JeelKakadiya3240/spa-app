"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { supabase } from "@/lib/supabase"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Building2, Users, Calendar, Stethoscope, MapPin, Phone, Mail, ExternalLink, ArrowRight } from "lucide-react"

interface Location {
  id: string
  name: string
  slug: string
  address?: string
  phone?: string
  email?: string
  is_active: boolean
}

export default function HomePage() {
  const [user, setUser] = useState<any>(null)
  const [locations, setLocations] = useState<Location[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    checkUser()
    fetchLocations()
  }, [])

  const checkUser = async () => {
    try {
      const {
        data: { user },
      } = await supabase.auth.getUser()

      if (user) {
        const { data: profile } = await supabase.from("user_profiles").select("*").eq("id", user.id).single()

        setUser({ ...user, ...profile })

        // If user is authenticated, redirect to dashboard
        router.push("/dashboard")
      }
    } catch (error) {
      console.error("Error checking user:", error)
      // Don't set error state for auth check failures on public page
    } finally {
      setLoading(false)
    }
  }

  const fetchLocations = async () => {
    try {
      console.log("Fetching locations...")

      const { data, error } = await supabase.from("locations").select("*").eq("is_active", true).order("name")

      if (error) {
        console.error("Supabase error:", error)
        throw error
      }

      console.log("Locations fetched successfully:", data?.length || 0)
      setLocations(data || [])
    } catch (error) {
      console.error("Error fetching locations:", error)
      setError("Failed to load locations")
      // Set some default locations for demo purposes
      setLocations([
        {
          id: "1",
          name: "Downtown Spa",
          slug: "downtown",
          address: "123 Main St, Downtown",
          phone: "(555) 123-4567",
          email: "downtown@jsospa.com",
          is_active: true,
        },
        {
          id: "2",
          name: "Uptown Wellness",
          slug: "uptown",
          address: "456 Oak Ave, Uptown",
          phone: "(555) 987-6543",
          email: "uptown@jsospa.com",
          is_active: true,
        },
      ])
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100">
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center py-6">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-blue-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">JS</span>
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gray-900">JSO Spa</h1>
                <p className="text-sm text-gray-600">Premium Wellness & Beauty</p>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <Button variant="outline" onClick={() => router.push("/login")}>
                Staff Login
              </Button>
              <Button onClick={() => router.push("/dashboard")}>
                Dashboard
                <ArrowRight className="h-4 w-4 ml-2" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Hero Section */}
      <section className="py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h1 className="text-5xl font-bold text-gray-900 mb-6">Welcome to JSO Spa</h1>
          <p className="text-xl text-gray-600 mb-8 max-w-3xl mx-auto">
            Experience luxury wellness and beauty treatments at our premium spa locations. Book your appointment today
            and discover a world of relaxation and rejuvenation.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Button size="lg" className="px-8">
              Book Appointment
              <Calendar className="h-5 w-5 ml-2" />
            </Button>
            <Button size="lg" variant="outline" className="px-8 bg-transparent">
              View Treatments
              <Stethoscope className="h-5 w-5 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">Why Choose JSO Spa?</h2>
            <p className="text-lg text-gray-600">
              We offer premium wellness services with professional care and attention to detail.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-8">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Stethoscope className="h-6 w-6 text-blue-600" />
                  Professional Treatments
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Expert therapists providing a wide range of wellness and beauty treatments tailored to your individual
                  needs.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <MapPin className="h-6 w-6 text-blue-600" />
                  Multiple Locations
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Conveniently located spa centers across the city, making it easy to find the perfect location for your
                  wellness journey.
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="h-6 w-6 text-blue-600" />
                  Personalized Care
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-gray-600">
                  Our dedicated staff provides personalized attention and care, ensuring every visit exceeds your
                  expectations.
                </p>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* Error Message */}
      {error && (
        <section className="py-8 bg-yellow-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="bg-yellow-100 border border-yellow-400 text-yellow-700 px-4 py-3 rounded">
              <p className="text-sm">
                <strong>Note:</strong> {error}. Showing demo locations below.
              </p>
            </div>
          </div>
        </section>
      )}

      {/* Locations Section */}
      {locations.length > 0 && (
        <section className="py-16 bg-gray-50">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="text-center mb-12">
              <h2 className="text-3xl font-bold text-gray-900 mb-4">Our Locations</h2>
              <p className="text-lg text-gray-600">Visit us at any of our premium spa locations.</p>
            </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {locations.map((location) => (
                <Card key={location.id} className="hover:shadow-lg transition-shadow">
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Building2 className="h-5 w-5 text-blue-600" />
                      {location.name}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    {location.address && (
                      <div className="flex items-start gap-2 text-sm text-gray-600">
                        <MapPin className="h-4 w-4 mt-0.5 text-gray-400" />
                        <span>{location.address}</span>
                      </div>
                    )}
                    {location.phone && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Phone className="h-4 w-4 text-gray-400" />
                        <span>{location.phone}</span>
                      </div>
                    )}
                    {location.email && (
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Mail className="h-4 w-4 text-gray-400" />
                        <span>{location.email}</span>
                      </div>
                    )}
                    <Separator />
                    <div className="flex gap-2">
                      <Button size="sm" className="flex-1" asChild>
                        <a href={`/first-visit/${location.slug}`}>
                          Book Here
                          <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* CTA Section */}
      <section className="py-20 bg-blue-600">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <h2 className="text-3xl font-bold text-white mb-4">Ready to Experience JSO Spa?</h2>
          <p className="text-xl text-blue-100 mb-8">
            Book your appointment today and start your wellness journey with us.
          </p>
          <div className="flex items-center justify-center gap-4">
            <Button size="lg" variant="secondary" className="px-8">
              Book Now
              <Calendar className="h-5 w-5 ml-2" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="px-8 text-white border-white hover:bg-white hover:text-blue-600 bg-transparent"
            >
              Contact Us
              <Phone className="h-5 w-5 ml-2" />
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid md:grid-cols-4 gap-8">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="h-8 w-8 rounded bg-blue-600 flex items-center justify-center">
                  <span className="text-white font-bold">JS</span>
                </div>
                <span className="text-xl font-bold">JSO Spa</span>
              </div>
              <p className="text-gray-400">
                Premium wellness and beauty treatments for your complete relaxation and rejuvenation.
              </p>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Services</h3>
              <ul className="space-y-2 text-gray-400">
                <li>Massage Therapy</li>
                <li>Facial Treatments</li>
                <li>Body Treatments</li>
                <li>Wellness Packages</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Company</h3>
              <ul className="space-y-2 text-gray-400">
                <li>About Us</li>
                <li>Our Locations</li>
                <li>Careers</li>
                <li>Contact</li>
              </ul>
            </div>

            <div>
              <h3 className="font-semibold mb-4">Support</h3>
              <ul className="space-y-2 text-gray-400">
                <li>Help Center</li>
                <li>Privacy Policy</li>
                <li>Terms of Service</li>
                <li>Staff Login</li>
              </ul>
            </div>
          </div>

          <Separator className="my-8 bg-gray-800" />

          <div className="flex flex-col md:flex-row justify-between items-center">
            <p className="text-gray-400">© 2024 JSO Spa. All rights reserved.</p>
            <div className="flex items-center gap-4 mt-4 md:mt-0">
              <Badge variant="secondary">Premium Wellness</Badge>
              <Badge variant="secondary">Professional Care</Badge>
            </div>
          </div>
        </div>
      </footer>
    </div>
  )
}
