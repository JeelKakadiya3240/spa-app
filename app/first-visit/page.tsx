"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Badge } from "@/components/ui/badge"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, MapPin, User } from "lucide-react"
import FirstVisitForm from "@/components/first-visit-form"
import { getAllLocations } from "@/lib/locations"
import { getCurrentUser } from "@/lib/user"

interface Location {
  id: string
  name: string
  city: string
  state: string
}

interface UserProfile {
  id: string
  first_name: string
  last_name: string
  role: string
}

export default function FirstVisitPage() {
  const [locations, setLocations] = useState<Location[]>([])
  const [selectedLocationId, setSelectedLocationId] = useState<string>("")
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null)
  const [showForm, setShowForm] = useState(false)
  const [completedForm, setCompletedForm] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadInitialData()
  }, [])

  const loadInitialData = async () => {
    try {
      setLoading(true)

      // Load current user
      const userResult = await getCurrentUser()
      if (userResult.success && userResult.user) {
        setCurrentUser(userResult.user)
      } else {
        setError("Please log in to access this page")
        return
      }

      // Load locations
      const locationsResult = await getAllLocations()
      if (locationsResult.success) {
        setLocations(locationsResult.locations || [])

        // Auto-select first location if user has access
        if (locationsResult.locations && locationsResult.locations.length > 0) {
          setSelectedLocationId(locationsResult.locations[0].id)
        }
      } else {
        setError(locationsResult.error || "Failed to load locations")
      }
    } catch (err) {
      setError("Failed to load initial data")
    } finally {
      setLoading(false)
    }
  }

  const handleStartForm = () => {
    if (!selectedLocationId) {
      setError("Please select a location first")
      return
    }
    setError(null)
    setShowForm(true)
  }

  const handleFormComplete = (formData: any) => {
    setCompletedForm(formData)
    setShowForm(false)
  }

  const handleNewForm = () => {
    setCompletedForm(null)
    setShowForm(true)
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  if (error && !currentUser) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <Alert className="max-w-md">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    )
  }

  if (showForm && selectedLocationId && currentUser) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <FirstVisitForm
          locationId={selectedLocationId}
          staffMemberId={currentUser.id}
          onComplete={handleFormComplete}
        />
      </div>
    )
  }

  if (completedForm) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="max-w-2xl mx-auto p-6">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <CardTitle className="text-2xl text-green-600">Form Completed Successfully!</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Form Details:</h3>
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Form ID:</span>
                    <span className="font-mono">{completedForm.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Client Status:</span>
                    <Badge variant={completedForm.client_status_at_time === "member" ? "default" : "secondary"}>
                      {completedForm.client_status_at_time?.toUpperCase()}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Total Amount:</span>
                    <span className="font-semibold">${completedForm.total_amount || 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Consent Signed:</span>
                    <span className={completedForm.consent_signed ? "text-green-600" : "text-red-600"}>
                      {completedForm.consent_signed ? "Yes" : "No"}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex space-x-4">
                <Button onClick={handleNewForm} className="flex-1">
                  Start New Form
                </Button>
                <Button variant="outline" onClick={() => (window.location.href = "/dashboard")} className="flex-1">
                  Back to Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto p-6">
        <Card>
          <CardHeader className="text-center">
            <CardTitle className="text-2xl">First Visit Form</CardTitle>
            <p className="text-gray-600">Complete intake forms for new and returning clients</p>
          </CardHeader>
          <CardContent className="space-y-6">
            {error && (
              <Alert>
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}

            {currentUser && (
              <div className="bg-blue-50 p-4 rounded-lg">
                <div className="flex items-center space-x-2">
                  <User className="w-5 h-5 text-blue-600" />
                  <div>
                    <p className="font-semibold">Staff Member</p>
                    <p className="text-sm text-gray-600">
                      {currentUser.first_name} {currentUser.last_name} ({currentUser.role})
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div>
              <label className="block text-sm font-medium mb-2">Select Location</label>
              <Select value={selectedLocationId} onValueChange={setSelectedLocationId}>
                <SelectTrigger>
                  <SelectValue placeholder="Choose a location..." />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location.id} value={location.id}>
                      <div className="flex items-center space-x-2">
                        <MapPin className="w-4 h-4" />
                        <span>
                          {location.name} - {location.city}, {location.state}
                        </span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold mb-2">Process Overview:</h3>
              <ol className="list-decimal list-inside space-y-1 text-sm text-gray-600">
                <li>Staff selects treatment and enters client information</li>
                <li>iPad is handed to client for medical information</li>
                <li>Client selects treatment preferences and add-ons (leads only)</li>
                <li>Client provides consent and digital signature</li>
                <li>Form is completed and saved to system</li>
              </ol>
            </div>

            <Button
              onClick={handleStartForm}
              className="w-full"
              size="lg"
              disabled={!selectedLocationId || !currentUser}
            >
              Start First Visit Form
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
