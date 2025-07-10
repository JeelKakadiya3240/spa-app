"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Label } from "@/components/ui/label"
import { Package, Clock, AlertTriangle, CheckCircle } from "lucide-react"

interface ClientPackageSession {
  id: string
  package_name: string
  sessions_remaining: number
  expires_at: string
  includes_treatment: boolean
  location_name: string
}

interface PackageSessionSelectorProps {
  clientId: string
  treatmentId: string
  treatmentName: string
  onSessionSelected: (sessionId: string) => void
  onNoPackageAvailable: () => void
}

export function PackageSessionSelector({
  clientId,
  treatmentId,
  treatmentName,
  onSessionSelected,
  onNoPackageAvailable,
}: PackageSessionSelectorProps) {
  const [availableSessions, setAvailableSessions] = useState<ClientPackageSession[]>([])
  const [selectedSession, setSelectedSession] = useState<string>("")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadAvailableSessions()
  }, [clientId, treatmentId])

  const loadAvailableSessions = async () => {
    try {
      setLoading(true)
      setError(null)

      // Mock data - replace with actual API call
      const mockSessions: ClientPackageSession[] = [
        {
          id: "session-1",
          package_name: "Wellness Essentials Package",
          sessions_remaining: 6,
          expires_at: "2024-06-15",
          includes_treatment: treatmentName === "Facial Treatment" || treatmentName === "Massage Therapy",
          location_name: "Downtown Spa",
        },
        {
          id: "session-2",
          package_name: "Advanced Skin Care Series",
          sessions_remaining: 4,
          expires_at: "2024-08-20",
          includes_treatment: treatmentName === "Chemical Peel" || treatmentName === "Microdermabrasion",
          location_name: "Downtown Spa",
        },
        {
          id: "session-3",
          package_name: "Laser Treatment Series",
          sessions_remaining: 2,
          expires_at: "2024-05-10", // Expiring soon
          includes_treatment: treatmentName === "Laser Hair Removal",
          location_name: "Downtown Spa",
        },
      ]

      // Filter sessions that include the treatment and have remaining sessions
      const validSessions = mockSessions.filter(
        (session) => session.includes_treatment && session.sessions_remaining > 0,
      )

      setAvailableSessions(validSessions)

      if (validSessions.length === 0) {
        onNoPackageAvailable()
      } else {
        // Auto-select the first valid session
        setSelectedSession(validSessions[0].id)
      }
    } catch (err) {
      console.error("Error loading package sessions:", err)
      setError(err instanceof Error ? err.message : "Failed to load package sessions")
    } finally {
      setLoading(false)
    }
  }

  const isExpiringSoon = (expiresAt: string) => {
    const expirationDate = new Date(expiresAt)
    const thirtyDaysFromNow = new Date()
    thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30)
    return expirationDate <= thirtyDaysFromNow
  }

  const handleUseSession = () => {
    if (selectedSession) {
      onSessionSelected(selectedSession)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="p-6">
          <div className="flex items-center justify-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-primary"></div>
            <span className="ml-2 text-sm text-muted-foreground">Checking available packages...</span>
          </div>
        </CardContent>
      </Card>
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

  if (availableSessions.length === 0) {
    return (
      <Alert>
        <Package className="h-4 w-4" />
        <AlertDescription>
          No packages available for {treatmentName}. This appointment will be charged individually.
        </AlertDescription>
      </Alert>
    )
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Package className="h-5 w-5" />
          Use Package Session
        </CardTitle>
        <CardDescription>Select which package to use for your {treatmentName} appointment</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <RadioGroup value={selectedSession} onValueChange={setSelectedSession}>
          {availableSessions.map((session) => (
            <div key={session.id} className="flex items-center space-x-2">
              <RadioGroupItem value={session.id} id={session.id} />
              <Label htmlFor={session.id} className="flex-1 cursor-pointer">
                <Card className="p-4 hover:bg-muted/50 transition-colors">
                  <div className="flex items-center justify-between">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-1">
                        <p className="font-medium">{session.package_name}</p>
                        {isExpiringSoon(session.expires_at) && (
                          <Badge variant="outline" className="text-xs text-orange-600 border-orange-600">
                            <Clock className="h-3 w-3 mr-1" />
                            Expires Soon
                          </Badge>
                        )}
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <p>{session.location_name}</p>
                        <p>Expires: {new Date(session.expires_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <Badge variant="secondary" className="mb-1">
                        {session.sessions_remaining} sessions left
                      </Badge>
                      <p className="text-xs text-muted-foreground">Free session</p>
                    </div>
                  </div>
                </Card>
              </Label>
            </div>
          ))}
        </RadioGroup>

        <div className="pt-4 border-t">
          <Button onClick={handleUseSession} disabled={!selectedSession} className="w-full">
            <CheckCircle className="h-4 w-4 mr-2" />
            Use Selected Package Session
          </Button>
        </div>

        <Alert>
          <Package className="h-4 w-4" />
          <AlertDescription>
            Using a package session will deduct 1 session from your selected package. This cannot be undone.
          </AlertDescription>
        </Alert>
      </CardContent>
    </Card>
  )
}
