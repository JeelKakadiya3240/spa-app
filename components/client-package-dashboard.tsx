"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, Clock, Package, AlertTriangle, MapPin, Phone } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { getPackageSessions, type PackageSession, isPackageExpiringSoon } from "@/lib/comprehensive-packages"

interface ClientPackageDashboardProps {
  clientId: string
  onBookAppointment?: (packageId: string, treatmentName: string) => void
}

export function ClientPackageDashboard({ clientId, onBookAppointment }: ClientPackageDashboardProps) {
  const [sessions, setSessions] = useState<PackageSession[]>([])
  const [selectedSession, setSelectedSession] = useState<PackageSession | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (clientId) {
      loadClientPackages()
    }
  }, [clientId])

  const loadClientPackages = async () => {
    try {
      setLoading(true)
      const clientSessions = await getPackageSessions(undefined, clientId)
      setSessions(clientSessions)
      if (clientSessions.length > 0) {
        setSelectedSession(clientSessions.find((s) => s.status === "active") || clientSessions[0])
      }
    } catch (err) {
      console.error("Failed to load client packages:", err)
      setError("Could not load your packages. Please try again later.")
    } finally {
      setLoading(false)
    }
  }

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

  const getProgressPercentage = (remaining: number, total: number) => {
    if (total === 0) return 0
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

  const activeSessions = sessions.filter((p) => p.status === "active")
  const pastSessions = sessions.filter((p) => p.status === "completed" || p.status === "expired")

  return (
    <div className="space-y-6">
      <div className="text-center md:text-left">
        <h2 className="text-2xl font-bold">My Treatment Packages</h2>
        <p className="text-muted-foreground mt-1">View your packages and book appointments.</p>
      </div>

      {sessions.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Package className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold mb-2">No Packages Yet</h3>
            <p className="text-muted-foreground mb-4">Speak with our staff to learn about our treatment packages.</p>
            <Button variant="outline">
              <Phone className="h-4 w-4 mr-2" /> Contact Us
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Tabs defaultValue="active" className="space-y-4">
          <TabsList className="grid w-full grid-cols-3">
            <TabsTrigger value="active">Active ({activeSessions.length})</TabsTrigger>
            <TabsTrigger value="history">History ({pastSessions.length})</TabsTrigger>
            {selectedSession && <TabsTrigger value="details">Package Details</TabsTrigger>}
          </TabsList>

          <TabsContent value="active" className="space-y-4">
            {activeSessions.map((session) => (
              <Card
                key={session.id}
                className={`cursor-pointer transition-colors ${
                  selectedSession?.id === session.id ? "ring-2 ring-primary" : "hover:bg-muted/50"
                }`}
                onClick={() => setSelectedSession(session)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{session.package?.name}</CardTitle>
                      <CardDescription className="flex items-center gap-4 mt-1">
                        <span className="flex items-center gap-1">
                          <MapPin className="h-3 w-3" /> {session.location?.name}
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" /> Expires {new Date(session.expires_at).toLocaleDateString()}
                        </span>
                      </CardDescription>
                    </div>
                    <div className="flex flex-col items-end gap-2">
                      {getStatusBadge(session.status)}
                      {isPackageExpiringSoon(session) && (
                        <Badge variant="outline" className="text-orange-600 border-orange-600">
                          <Clock className="h-3 w-3 mr-1" /> Expires Soon
                        </Badge>
                      )}
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div>
                      <div className="flex justify-between text-sm mb-2">
                        <span>Sessions Progress</span>
                        <span>
                          {session.total_sessions - session.sessions_remaining} of {session.total_sessions} used
                        </span>
                      </div>
                      <Progress
                        value={getProgressPercentage(session.sessions_remaining, session.total_sessions)}
                        className="h-2"
                      />
                    </div>
                    <div className="flex gap-2 pt-2">
                      {onBookAppointment && session.sessions_remaining > 0 && (
                        <Button
                          onClick={(e) => {
                            e.stopPropagation()
                            // This needs a way to know which treatment to book.
                            // For now, we'll just pass the package ID.
                            onBookAppointment(session.id, session.package?.name || "treatment")
                          }}
                          className="flex-1"
                        >
                          <Calendar className="h-4 w-4 mr-2" /> Book Appointment
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </TabsContent>
          {/* History and Details tabs would be implemented similarly */}
        </Tabs>
      )}
    </div>
  )
}
