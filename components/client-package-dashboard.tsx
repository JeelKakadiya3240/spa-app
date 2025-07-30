"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Clock, Package, CheckCircle, AlertTriangle, MapPin, History, Phone } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"

interface ClientPackage {
  id: string
  package_name: string
  location_name: string
  total_sessions: number
  sessions_remaining: number
  expires_at: string
  purchased_at: string
  status: "active" | "expired" | "completed"
  treatments: Array<{
    name: string
    quantity: number
    duration: number
  }>
  usage_history: Array<{
    treatment_name: string
    used_at: string
    location_name: string
    notes?: string
  }>
}

interface ClientPackageDashboardProps {
  clientId: string
  onBookAppointment?: (packageId: string, treatmentName: string) => void
}

export function ClientPackageDashboard({ clientId, onBookAppointment }: ClientPackageDashboardProps) {
  const [packages, setPackages] = useState<ClientPackage[]>([])
  const [selectedPackage, setSelectedPackage] = useState<ClientPackage | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Mock data - replace with actual API call
  useEffect(() => {
    const mockPackages: ClientPackage[] = [
      {
        id: "1",
        package_name: "Wellness Essentials Package",
        location_name: "Downtown Spa",
        total_sessions: 10,
        sessions_remaining: 6,
        expires_at: "2024-06-15",
        purchased_at: "2024-01-15",
        status: "active",
        treatments: [
          { name: "Facial Treatment", quantity: 4, duration: 60 },
          { name: "Massage Therapy", quantity: 4, duration: 90 },
          { name: "Consultation", quantity: 2, duration: 30 },
        ],
        usage_history: [
          {
            treatment_name: "Facial Treatment",
            used_at: "2024-01-20T10:00:00Z",
            location_name: "Downtown Spa",
            notes: "First session - skin analysis completed",
          },
          {
            treatment_name: "Massage Therapy",
            used_at: "2024-01-25T14:30:00Z",
            location_name: "Downtown Spa",
          },
          {
            treatment_name: "Consultation",
            used_at: "2024-02-01T11:00:00Z",
            location_name: "Downtown Spa",
            notes: "Follow-up consultation",
          },
          {
            treatment_name: "Facial Treatment",
            used_at: "2024-02-10T15:00:00Z",
            location_name: "Downtown Spa",
          },
        ],
      },
      {
        id: "2",
        package_name: "Laser Treatment Series",
        location_name: "Downtown Spa",
        total_sessions: 6,
        sessions_remaining: 4,
        expires_at: "2024-08-20",
        purchased_at: "2024-02-20",
        status: "active",
        treatments: [{ name: "Laser Hair Removal", quantity: 6, duration: 45 }],
        usage_history: [
          {
            treatment_name: "Laser Hair Removal",
            used_at: "2024-02-25T13:00:00Z",
            location_name: "Downtown Spa",
            notes: "Session 1 - legs",
          },
          {
            treatment_name: "Laser Hair Removal",
            used_at: "2024-03-15T16:00:00Z",
            location_name: "Downtown Spa",
            notes: "Session 2 - legs",
          },
        ],
      },
    ]

    setTimeout(() => {
      setPackages(mockPackages)
      setSelectedPackage(mockPackages[0])
      setLoading(false)
    }, 1000)
  }, [clientId])

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "active":
        return <Badge className="bg-green-100 text-green-800 border-green-200">Active</Badge>
      case "expired":
        return <Badge variant="destructive">Expired</Badge>
      case "completed":
        return (
          <Badge variant="outline" className="bg-gray-100">
            Completed
          </Badge>
        )
      default:
        return <Badge variant="outline">{status}</Badge>
    }
  }

  const isExpiringSoon = (expiresAt: string) => {
    const expirationDate = new Date(expiresAt)
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
    return expirationDate <= thirtyDaysFromNow
  }

  const getProgressPercentage = (remaining: number, total: number) => {
    return ((total - remaining) / total) * 100
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        <span className="ml-2 text-sm text-muted-foreground">Loading your packages...</span>
      </div>
    )
  }

  if (error) {
    return (
      <Alert variant="destructive">
        <AlertTriangle className="h-4 w-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    )
  }

  const activePackages = packages.filter((p) => p.status === "active")
  const completedPackages = packages.filter((p) => p.status === "completed" || p.status === "expired")

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="text-center md:text-left">
        <h2 className="text-2xl font-bold">My Treatment Packages</h2>
        <p className="text-muted-foreground mt-1">
          View your packages and book appointments using your available sessions
        </p>
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center space-x-2">
              <Package className="h-4 w-4 text-blue-600" />
              <div>
                <p className="text-2xl font-bold">{activePackages.length}</p>
                <p className="text-xs text-muted-foreground">Active Packages</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center space-x-2">
              <Calendar className="h-4 w-4 text-green-600" />
              <div>
                <p className="text-2xl font-bold">{activePackages.reduce((sum, p) => sum + p.sessions_remaining, 0)}</p>
                <p className="text-xs text-muted-foreground">Sessions Left</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center space-x-2">
              <CheckCircle className="h-4 w-4 text-purple-600" />
              <div>
                <p className="text-2xl font-bold">{packages.reduce((sum, p) => sum + p.usage_history.length, 0)}</p>
                <p className="text-xs text-muted-foreground">Sessions Used</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4 text-center">
            <div className="flex items-center justify-center space-x-2">
              <Clock className="h-4 w-4 text-orange-600" />
              <div>
                <p className="text-2xl font-bold">{completedPackages.length}</p>
                <p className="text-xs text-muted-foreground">Completed</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {packages.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Packages Yet</h3>
            <p className="text-muted-foreground mb-4">
              Speak with our staff during your next visit to learn about our treatment packages.
            </p>
            <Button variant="outline">
              <Phone className="h-4 w-4 mr-2" />
              Contact Us
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="active" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="active">Active ({activePackages.length})</TabsTrigger>
            <TabsTrigger value="history">History ({completedPackages.length})</TabsTrigger>
            {selectedPackage && <TabsTrigger value="details">Package Details</TabsTrigger>}
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {activePackages.length === 0 ? (
              <Card>
                <CardContent className="p-6 text-center">
                  <AlertTriangle className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                  <p className="text-muted-foreground">No active packages</p>
                </CardContent>
              </Card>
            ) : (
              <div className="grid gap-4">
                {activePackages.map((pkg) => (
                  <Card
                    key={pkg.id}
                    className={`cursor-pointer transition-colors ${
                      selectedPackage?.id === pkg.id ? "ring-2 ring-primary" : "hover:bg-muted/50"
                    }`}
                    onClick={() => setSelectedPackage(pkg)}
                  >
                    <CardHeader>
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <CardTitle className="text-lg">{pkg.package_name}</CardTitle>
                          <CardDescription className="flex items-center gap-4 mt-1">
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3 w-3" />
                              {pkg.location_name}
                            </span>
                            <span className="flex items-center gap-1">
                              <Calendar className="h-3 w-3" />
                              Expires {new Date(pkg.expires_at).toLocaleDateString()}
                            </span>
                          </CardDescription>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          {getStatusBadge(pkg.status)}
                          {isExpiringSoon(pkg.expires_at) && (
                            <Badge variant="outline" className="text-orange-600 border-orange-600">
                              <Clock className="h-3 w-3 mr-1" />
                              Expires Soon
                            </Badge>
                          )}
                        </div>
                      </div>
                    </CardHeader>

                    <CardContent>
                      <div className="space-y-4">
                        {/* Progress Bar */}
                        <div>
                          <div className="flex justify-between text-sm mb-2">
                            <span>Sessions Progress</span>
                            <span>
                              {pkg.total_sessions - pkg.sessions_remaining} of {pkg.total_sessions} used
                            </span>
                          </div>
                          <Progress
                            value={getProgressPercentage(pkg.sessions_remaining, pkg.total_sessions)}
                            className="h-2"
                          />
                        </div>

                        {/* Package Summary */}
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <p className="text-muted-foreground">Sessions Remaining</p>
                            <p className="font-semibold text-lg text-green-600">{pkg.sessions_remaining}</p>
                          </div>
                          <div>
                            <p className="text-muted-foreground">Purchased</p>
                            <p className="font-semibold">{new Date(pkg.purchased_at).toLocaleDateString()}</p>
                          </div>
                        </div>

                        {/* Available Treatments */}
                        <div>
                          <p className="text-sm font-medium mb-2">Available Treatments:</p>
                          <div className="flex flex-wrap gap-2">
                            {pkg.treatments.map((treatment, index) => (
                              <Badge key={index} variant="secondary" className="text-xs">
                                {treatment.name} ({treatment.duration}min)
                              </Badge>
                            ))}
                          </div>
                        </div>

                        {/* Action Buttons */}
                        <div className="flex gap-2 pt-2">
                          {onBookAppointment && pkg.sessions_remaining > 0 && (
                            <Button
                              onClick={(e) => {
                                e.stopPropagation()
                                onBookAppointment(pkg.id, pkg.treatments[0].name)
                              }}
                              className="flex-1"
                            >
                              <Calendar className="h-4 w-4 mr-2" />
                              Book Appointment
                            </Button>
                          )}
                          <Button
                            variant="outline"
                            onClick={(e) => {
                              e.stopPropagation()
                              setSelectedPackage(pkg)
                            }}
                          >
                            <History className="h-4 w-4 mr-2" />
                            View Details
                          </Button>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="history" className="space-y-4">
            <div className="grid gap-4">
              {completedPackages.map((pkg) => (
                <Card key={pkg.id} className="opacity-75">
                  <CardHeader>
                    <div className="flex items-start justify-between">
                      <div>
                        <CardTitle className="text-lg">{pkg.package_name}</CardTitle>
                        <CardDescription className="flex items-center gap-4 mt-1">
                          <span className="flex items-center gap-1">
                            <MapPin className="h-3 w-3" />
                            {pkg.location_name}
                          </span>
                          <span className="flex items-center gap-1">
                            <Calendar className="h-3 w-3" />
                            Purchased {new Date(pkg.purchased_at).toLocaleDateString()}
                          </span>
                        </CardDescription>
                      </div>
                      {getStatusBadge(pkg.status)}
                    </div>
                  </CardHeader>

                  <CardContent>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-muted-foreground">Total Sessions</p>
                        <p className="font-semibold">{pkg.total_sessions}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Sessions Used</p>
                        <p className="font-semibold">{pkg.usage_history.length}</p>
                      </div>
                      <div>
                        <p className="text-muted-foreground">Completion</p>
                        <p className="font-semibold">
                          {Math.round((pkg.usage_history.length / pkg.total_sessions) * 100)}%
                        </p>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {selectedPackage && (
            <TabsContent value="details" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Package Details - {selectedPackage.package_name}</CardTitle>
                  <CardDescription>Complete information about your treatment package</CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Package Info */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div>
                      <h4 className="font-semibold mb-3">Package Information</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Location:</span>
                          <span>{selectedPackage.location_name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Purchased:</span>
                          <span>{new Date(selectedPackage.purchased_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Expires:</span>
                          <span>{new Date(selectedPackage.expires_at).toLocaleDateString()}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Status:</span>
                          <span>{getStatusBadge(selectedPackage.status)}</span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-semibold mb-3">Session Summary</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Total Sessions:</span>
                          <span>{selectedPackage.total_sessions}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sessions Used:</span>
                          <span>{selectedPackage.usage_history.length}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Sessions Remaining:</span>
                          <span className="font-semibold text-green-600">{selectedPackage.sessions_remaining}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-muted-foreground">Progress:</span>
                          <span>
                            {Math.round(
                              ((selectedPackage.total_sessions - selectedPackage.sessions_remaining) /
                                selectedPackage.total_sessions) *
                                100,
                            )}
                            %
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Included Treatments */}
                  <div>
                    <h4 className="font-semibold mb-3">Included Treatments</h4>
                    <div className="grid gap-3">
                      {selectedPackage.treatments.map((treatment, index) => (
                        <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">{treatment.name}</p>
                            <p className="text-sm text-muted-foreground">{treatment.duration} minutes per session</p>
                          </div>
                          <Badge variant="outline">{treatment.quantity} sessions</Badge>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Usage History */}
                  <div>
                    <h4 className="font-semibold mb-3">Usage History</h4>
                    {selectedPackage.usage_history.length === 0 ? (
                      <div className="text-center py-8 border rounded-lg">
                        <History className="h-8 w-8 text-muted-foreground mx-auto mb-2" />
                        <p className="text-muted-foreground">No sessions used yet</p>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        {selectedPackage.usage_history.map((usage, index) => (
                          <div key={index} className="flex items-start justify-between p-4 border rounded-lg">
                            <div className="flex items-start space-x-3">
                              <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center mt-1">
                                <CheckCircle className="h-4 w-4 text-primary" />
                              </div>
                              <div>
                                <p className="font-medium">{usage.treatment_name}</p>
                                <p className="text-sm text-muted-foreground">{usage.location_name}</p>
                                {usage.notes && <p className="text-sm text-muted-foreground mt-1">{usage.notes}</p>}
                              </div>
                            </div>
                            <div className="text-right">
                              <p className="text-sm font-medium">{new Date(usage.used_at).toLocaleDateString()}</p>
                              <p className="text-xs text-muted-foreground">
                                {new Date(usage.used_at).toLocaleTimeString([], {
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </p>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      )}
    </div>
  )
}
