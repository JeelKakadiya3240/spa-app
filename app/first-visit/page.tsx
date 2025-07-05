"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard-layout"
import { FirstVisitForm } from "@/components/first-visit-form"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, Clock, Users, Clipboard } from "lucide-react"
import { getCurrentUserWithProfile } from "@/lib/user"

export default function FirstVisitPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [currentLocation, setCurrentLocation] = useState<any>(null)
  const [showForm, setShowForm] = useState(false)
  const [completedForm, setCompletedForm] = useState<any>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    loadUserData()
  }, [])

  const loadUserData = async () => {
    try {
      const result = await getCurrentUserWithProfile()
      if (result.success && result.user) {
        setUser(result.user)
        setCurrentLocation(result.currentLocation)
      } else {
        router.push("/login")
      }
    } catch (error) {
      console.error("Error loading user data:", error)
      router.push("/login")
    } finally {
      setLoading(false)
    }
  }

  const handleStartForm = () => {
    setShowForm(true)
  }

  const handleFormComplete = (formData: any) => {
    setCompletedForm(formData)
    setShowForm(false)
  }

  const handleStartNew = () => {
    setCompletedForm(null)
    setShowForm(false)
  }

  if (loading) {
    return (
      <DashboardLayout currentPath="/first-visit">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  if (!user || !currentLocation) {
    return (
      <DashboardLayout currentPath="/first-visit">
        <div className="space-y-6">
          {/* Header */}
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">First Visit Form</h1>
            <p className="text-muted-foreground">
              Complete intake forms for new clients and manage their first visit experience.
            </p>
          </div>

          {/* Process Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clipboard className="h-5 w-5" />
                Process Overview
              </CardTitle>
              <CardDescription>Follow these steps to complete a first visit form</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-5">
                {[
                  { step: 1, title: "Treatment Selection", icon: CheckCircle, status: "active" },
                  { step: 2, title: "Client Information", icon: Users, status: "pending" },
                  { step: 3, title: "Medical History", icon: Clipboard, status: "pending" },
                  { step: 4, title: "Preferences", icon: Clock, status: "pending" },
                  { step: 5, title: "Consent & Signature", icon: CheckCircle, status: "pending" },
                ].map((item) => (
                  <div key={item.step} className="flex flex-col items-center text-center space-y-2">
                    <div
                      className={`flex h-12 w-12 items-center justify-center rounded-full border-2 ${
                        item.status === "active"
                          ? "border-primary bg-primary text-primary-foreground"
                          : "border-muted-foreground/20 bg-muted text-muted-foreground"
                      }`}
                    >
                      <item.icon className="h-5 w-5" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-sm font-medium">{item.title}</p>
                      <Badge variant={item.status === "active" ? "default" : "secondary"} className="text-xs">
                        Step {item.step}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          {/* Instructions */}
          <Card className="mt-6">
            <CardHeader>
              <CardTitle>Instructions</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="prose prose-sm max-w-none">
                <ul className="space-y-2">
                  <li>
                    <strong>Step 1:</strong> Staff member selects the treatment and enters basic client information
                  </li>
                  <li>
                    <strong>Step 2:</strong> Hand the iPad to the client to complete medical history and treatment
                    preferences
                  </li>
                  <li>
                    <strong>Step 3:</strong> Review all information with the client and obtain digital signature for
                    consent
                  </li>
                  <li>
                    <strong>Note:</strong> Add-on services are only offered to new clients (leads) during their first
                    visit
                  </li>
                  <li>
                    <strong>Tip:</strong> The system will automatically detect returning clients and show their visit
                    history
                  </li>
                </ul>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  if (completedForm) {
    return (
      <DashboardLayout currentPath="/first-visit">
        <div className="max-w-2xl mx-auto">
          <Card>
            <CardHeader className="text-center">
              <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
                <CheckCircle className="w-8 h-8 text-green-600" />
              </div>
              <CardTitle className="text-2xl text-green-600">Form Completed Successfully!</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6 text-center">
              <div className="bg-gray-50 p-4 rounded-lg">
                <h3 className="font-semibold mb-2">Form Details</h3>
                <div className="text-sm text-gray-600 space-y-1">
                  <p>
                    <strong>Form ID:</strong> {completedForm.id}
                  </p>
                  <p>
                    <strong>Client:</strong> {completedForm.client_name || "New Client"}
                  </p>
                  <p>
                    <strong>Treatment:</strong> {completedForm.treatment_name}
                  </p>
                  <p>
                    <strong>Total Amount:</strong> ${completedForm.total_amount || 0}
                  </p>
                  <p>
                    <strong>Completed:</strong> {new Date().toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-gray-600">
                  The first visit form has been saved successfully. The client information and treatment preferences
                  have been recorded in the system.
                </p>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={handleStartNew}
                    className="h-12 bg-blue-500 text-white rounded-lg px-4 py-2 flex items-center gap-2"
                  >
                    <Users className="w-4 h-4" />
                    Start New Form
                  </button>
                  <button
                    onClick={() => router.push("/clients")}
                    className="h-12 bg-gray-200 text-gray-800 rounded-lg px-4 py-2 flex items-center gap-2"
                  >
                    <Clipboard className="w-4 h-4" />
                    View Clients
                  </button>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  if (showForm) {
    return (
      <DashboardLayout currentPath="/first-visit">
        <div className="mb-4">
          <button
            onClick={() => setShowForm(false)}
            className="h-12 bg-gray-200 text-gray-800 rounded-lg px-4 py-2 flex items-center gap-2"
          >
            <Clock className="w-4 h-4" />
            Back to Overview
          </button>
        </div>
        <FirstVisitForm locationId={currentLocation.id} staffMemberId={user.id} onComplete={handleFormComplete} />
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPath="/first-visit">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">First Visit Form</h1>
          <p className="text-gray-600">Complete intake forms for new clients visiting {currentLocation.name}</p>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          {/* Process Overview */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clipboard className="w-5 h-5" />
                Process Overview
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">
                    1
                  </div>
                  <div>
                    <h4 className="font-medium">Staff Selection</h4>
                    <p className="text-sm text-gray-600">Choose treatment and verify client information</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">
                    2
                  </div>
                  <div>
                    <h4 className="font-medium">Client Completion</h4>
                    <p className="text-sm text-gray-600">Client fills out medical history and preferences on iPad</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">
                    3
                  </div>
                  <div>
                    <h4 className="font-medium">Consent & Signature</h4>
                    <p className="text-sm text-gray-600">Review treatment details and obtain digital consent</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Current Session Info */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="w-5 h-5" />
                Session Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-3">
                <div>
                  <label className="text-sm font-medium text-gray-600">Staff Member</label>
                  <p className="font-medium">
                    {user.first_name && user.last_name ? `${user.first_name} ${user.last_name}` : user.email}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-600">Location</label>
                  <p className="font-medium">{currentLocation.name}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-600">Date & Time</label>
                  <p className="font-medium">{new Date().toLocaleString()}</p>
                </div>
              </div>

              <button
                onClick={handleStartForm}
                className="w-full h-12 text-base bg-blue-500 text-white rounded-lg flex items-center gap-2"
              >
                <Users className="w-5 h-5" />
                Start First Visit Form
              </button>
            </CardContent>
          </Card>
        </div>

        {/* Instructions */}
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Instructions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="prose prose-sm max-w-none">
              <ul className="space-y-2">
                <li>
                  <strong>Step 1:</strong> Staff member selects the treatment and enters basic client information
                </li>
                <li>
                  <strong>Step 2:</strong> Hand the iPad to the client to complete medical history and treatment
                  preferences
                </li>
                <li>
                  <strong>Step 3:</strong> Review all information with the client and obtain digital signature for
                  consent
                </li>
                <li>
                  <strong>Note:</strong> Add-on services are only offered to new clients (leads) during their first
                  visit
                </li>
                <li>
                  <strong>Tip:</strong> The system will automatically detect returning clients and show their visit
                  history
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
