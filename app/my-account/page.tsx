"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { User, Package, Calendar, Clock, MapPin, Phone, Mail, AlertTriangle, CheckCircle, LogOut } from "lucide-react"
import type { ClientProfile } from "@/lib/client-auth"
import { useRouter } from "next/navigation"

interface ClientPackage {
  id: string
  package_name: string
  total_sessions: number
  used_sessions: number
  remaining_sessions: number
  expires_at: string
  location_name: string
  status: "active" | "expired" | "completed"
  treatments: string[]
}

interface ClientAppointment {
  id: string
  treatment_name: string
  appointment_date: string
  status: "upcoming" | "completed" | "cancelled"
  location_name: string
  staff_name: string
  used_package?: boolean
}

export default function MyAccountPage() {
  const router = useRouter()
  const [client, setClient] = useState<ClientProfile | null>(null)
  const [packages, setPackages] = useState<ClientPackage[]>([])
  const [appointments, setAppointments] = useState<ClientAppointment[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    // Get client session from localStorage
    const sessionData = localStorage.getItem("client_session")
    if (!sessionData) {
      router.push("/client-login")
      return
    }

    try {
      const session = JSON.parse(sessionData)
      setClient(session.client)

      // Load client data
      loadClientData(session.client.id)
    } catch (err) {
      console.error("Error parsing session:", err)
      router.push("/client-login")
    }
  }, [router])

  const loadClientData = async (clientId: string) => {
    try {
      setLoading(true)

      // Mock data - in real app, fetch from API
      const mockPackages: ClientPackage[] = [
        {
          id: "1",
          package_name: "Wellness Package",
          total_sessions: 10,
          used_sessions: 3,
          remaining_sessions: 7,
          expires_at: "2024-06-15",
          location_name: "Downtown Spa",
          status: "active",
          treatments: ["Facial Treatment", "Body Massage", "Aromatherapy"],
        },
        {
          id: "2",
          package_name: "Beauty Essentials",
          total_sessions: 5,
          used_sessions: 5,
          remaining_sessions: 0,
          expires_at: "2024-03-20",
          location_name: "Uptown Wellness",
          status: "completed",
          treatments: ["Facial Treatment", "Eyebrow Shaping"],
        },
      ]

      const mockAppointments: ClientAppointment[] = [
        {
          id: "1",
          treatment_name: "Facial Treatment",
          appointment_date: "2024-02-20T14:00:00",
          status: "upcoming",
          location_name: "Downtown Spa",
          staff_name: "Sarah Johnson",
          used_package: true,
        },
        {
          id: "2",
          treatment_name: "Body Massage",
          appointment_date: "2024-02-10T10:30:00",
          status: "completed",
          location_name: "Downtown Spa",
          staff_name: "Mike Chen",
          used_package: true,
        },
      ]

      setPackages(mockPackages)
      setAppointments(mockAppointments)
    } catch (err) {
      console.error("Error loading client data:", err)
      setError("Failed to load your account data")
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem("client_session")
    router.push("/client-login")
  }

  const getPackageStatusColor = (status: string) => {
    switch (status) {
      case "active":
        return "bg-green-100 text-green-800"
      case "expired":
        return "bg-red-100 text-red-800"
      case "completed":
        return "bg-gray-100 text-gray-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const getAppointmentStatusColor = (status: string) => {
    switch (status) {
      case "upcoming":
        return "bg-blue-100 text-blue-800"
      case "completed":
        return "bg-green-100 text-green-800"
      case "cancelled":
        return "bg-red-100 text-red-800"
      default:
        return "bg-gray-100 text-gray-800"
    }
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    })
  }

  const formatDateTime = (dateString: string) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    })
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading your account...</p>
        </div>
      </div>
    )
  }

  if (!client) {
    return null
  }

  const activePackages = packages.filter((p) => p.status === "active")
  const totalRemainingSessions = activePackages.reduce((sum, p) => sum + p.remaining_sessions, 0)
  const upcomingAppointments = appointments.filter((a) => a.status === "upcoming")

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b">
        <div className="max-w-4xl mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-2xl font-bold">Welcome back, {client.first_name}!</h1>
              <p className="text-muted-foreground">Member #{client.membership_number}</p>
            </div>
            <Button variant="outline" onClick={handleLogout}>
              <LogOut className="h-4 w-4 mr-2" />
              Sign Out
            </Button>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">
        {error && (
          <Alert variant="destructive">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <Package className="h-5 w-5 text-blue-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Active Packages</p>
                  <p className="text-2xl font-bold">{activePackages.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-full flex items-center justify-center">
                  <Clock className="h-5 w-5 text-green-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Sessions Remaining</p>
                  <p className="text-2xl font-bold">{totalRemainingSessions}</p>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-purple-100 rounded-full flex items-center justify-center">
                  <Calendar className="h-5 w-5 text-purple-600" />
                </div>
                <div>
                  <p className="text-sm text-muted-foreground">Upcoming Appointments</p>
                  <p className="text-2xl font-bold">{upcomingAppointments.length}</p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="packages" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="packages">My Packages</TabsTrigger>
            <TabsTrigger value="appointments">Appointments</TabsTrigger>
            <TabsTrigger value="history">History</TabsTrigger>
            <TabsTrigger value="profile">Profile</TabsTrigger>
          </TabsList>

          <TabsContent value="packages" className="space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-xl font-semibold">Your Packages</h2>
              <Button>
                <Calendar className="h-4 w-4 mr-2" />
                Book Appointment
              </Button>
            </div>

            {packages.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-medium mb-2">No packages yet</h3>
                  <p className="text-muted-foreground mb-4">
                    Speak with our staff during your next visit to learn about our packages
                  </p>
                  <Button variant="outline">
                    <Phone className="h-4 w-4 mr-2" />
                    Contact Us
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {packages.map((pkg) => (
                  <Card key={pkg.id}>
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-lg">{pkg.package_name}</CardTitle>
                          <CardDescription>
                            <MapPin className="h-4 w-4 inline mr-1" />
                            {pkg.location_name}
                          </CardDescription>
                        </div>
                        <Badge className={getPackageStatusColor(pkg.status)}>{pkg.status}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      {/* Progress */}
                      <div>
                        <div className="flex justify-between text-sm mb-2">
                          <span>Sessions Used</span>
                          <span>
                            {pkg.used_sessions} of {pkg.total_sessions}
                          </span>
                        </div>
                        <Progress value={(pkg.used_sessions / pkg.total_sessions) * 100} className="h-2" />
                        <p className="text-sm text-muted-foreground mt-1">
                          {pkg.remaining_sessions} sessions remaining
                        </p>
                      </div>

                      {/* Expiration */}
                      <div className="flex items-center gap-2 text-sm">
                        <Clock className="h-4 w-4" />
                        <span>Expires: {formatDate(pkg.expires_at)}</span>
                        {new Date(pkg.expires_at) < new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) && (
                          <Badge variant="outline" className="text-orange-600 border-orange-200">
                            Expiring Soon
                          </Badge>
                        )}
                      </div>

                      {/* Treatments */}
                      <div>
                        <p className="text-sm font-medium mb-2">Included Treatments:</p>
                        <div className="flex flex-wrap gap-2">
                          {pkg.treatments.map((treatment, index) => (
                            <Badge key={index} variant="secondary">
                              {treatment}
                            </Badge>
                          ))}
                        </div>
                      </div>

                      {pkg.status === "active" && pkg.remaining_sessions > 0 && (
                        <Button className="w-full">
                          <Calendar className="h-4 w-4 mr-2" />
                          Book Session
                        </Button>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="appointments" className="space-y-4">
            <h2 className="text-xl font-semibold">Your Appointments</h2>

            {appointments.length === 0 ? (
              <Card>
                <CardContent className="p-8 text-center">
                  <Calendar className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <h3 className="font-medium mb-2">No appointments scheduled</h3>
                  <p className="text-muted-foreground mb-4">
                    Book your next appointment to continue your wellness journey
                  </p>
                  <Button>
                    <Calendar className="h-4 w-4 mr-2" />
                    Book Appointment
                  </Button>
                </CardContent>
              </Card>
            ) : (
              <div className="space-y-4">
                {appointments.map((appointment) => (
                  <Card key={appointment.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <h3 className="font-medium">{appointment.treatment_name}</h3>
                            <Badge className={getAppointmentStatusColor(appointment.status)}>
                              {appointment.status}
                            </Badge>
                            {appointment.used_package && <Badge variant="outline">Package Session</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {formatDateTime(appointment.appointment_date)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3 inline mr-1" />
                            {appointment.location_name} • {appointment.staff_name}
                          </p>
                        </div>
                        {appointment.status === "upcoming" && (
                          <div className="flex gap-2">
                            <Button variant="outline" size="sm">
                              Reschedule
                            </Button>
                            <Button variant="outline" size="sm">
                              Cancel
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <h2 className="text-xl font-semibold">Treatment History</h2>

            <div className="space-y-4">
              {appointments
                .filter((a) => a.status === "completed")
                .map((appointment) => (
                  <Card key={appointment.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <CheckCircle className="h-4 w-4 text-green-600" />
                            <h3 className="font-medium">{appointment.treatment_name}</h3>
                            {appointment.used_package && <Badge variant="outline">Package Session</Badge>}
                          </div>
                          <p className="text-sm text-muted-foreground">
                            {formatDateTime(appointment.appointment_date)}
                          </p>
                          <p className="text-sm text-muted-foreground">
                            <MapPin className="h-3 w-3 inline mr-1" />
                            {appointment.location_name} • {appointment.staff_name}
                          </p>
                        </div>
                        <Button variant="outline" size="sm">
                          Book Again
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
            </div>
          </TabsContent>

          <TabsContent value="profile" className="space-y-4">
            <h2 className="text-xl font-semibold">Profile Information</h2>

            <Card>
              <CardHeader>
                <CardTitle>Personal Details</CardTitle>
                <CardDescription>Your account information</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Full Name</Label>
                    <p className="text-sm text-muted-foreground">{client.full_name}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Membership Number</Label>
                    <p className="text-sm text-muted-foreground">{client.membership_number}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Email</Label>
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <Mail className="h-4 w-4" />
                      {client.email}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Phone</Label>
                    <p className="text-sm text-muted-foreground flex items-center gap-2">
                      <Phone className="h-4 w-4" />
                      {client.phone}
                    </p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Member Since</Label>
                    <p className="text-sm text-muted-foreground">{formatDate(client.created_at)}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Total Visits</Label>
                    <p className="text-sm text-muted-foreground">{client.total_visits}</p>
                  </div>
                </div>

                <div className="pt-4 border-t">
                  <Button variant="outline">
                    <User className="h-4 w-4 mr-2" />
                    Update Profile
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  )
}

function Label({ children, className }: { children: React.ReactNode; className?: string }) {
  return <label className={className}>{children}</label>
}
