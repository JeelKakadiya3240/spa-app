"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { DashboardLayout } from "@/components/dashboard-layout"
import { FirstVisitForm } from "@/components/first-visit-form"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { CheckCircle, Clock, Users, Clipboard, AlertCircle, Shield, UserCheck, Calendar } from "lucide-react"
import { getCurrentUserWithProfile } from "@/lib/user"
import { Alert, AlertDescription } from "@/components/ui/alert"

export default function FirstVisitPage() {
  const router = useRouter()
  const [userContext, setUserContext] = useState<any>(null)
  const [showForm, setShowForm] = useState(false)
  const [completedForm, setCompletedForm] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    loadUserData()
  }, [])

  const loadUserData = async () => {
    try {
      console.log("FirstVisit: Loading user data...")
      const result = await getCurrentUserWithProfile()

      if (!result) {
        console.log("FirstVisit: No user context found, redirecting to login")
        setError("Authentication required. Please log in.")
        setTimeout(() => router.push("/login"), 2000)
        return
      }

      console.log("FirstVisit: User context loaded:", {
        role: result.profile.role,
        currentLocation: result.currentLocation?.name || "None",
        needsLocationSelection: result.needsLocationSelection,
      })

      // Check if user role is allowed to use first visit forms
      const allowedRoles = ["aesthetician", "consultant"]
      if (!allowedRoles.includes(result.profile.role)) {
        console.log("FirstVisit: User role not allowed:", result.profile.role)
        setError(
          `Access denied. First visit forms can only be completed by aestheticians and consultants. Your role: ${result.profile.role}`,
        )
        setLoading(false)
        return
      }

      // If user needs location selection, don't redirect - let DashboardLayout handle it
      if (result.needsLocationSelection) {
        console.log("FirstVisit: User needs location selection, will be handled by DashboardLayout")
        setUserContext(result)
        setLoading(false)
        return
      }

      // Check if user has a specific location (not "all locations")
      if (!result.currentLocation || result.currentLocation.isAllLocations) {
        console.log("FirstVisit: User has all locations access or no specific location")
        setError(
          "First visit forms require a specific location context. Please contact your administrator to assign you to a specific location.",
        )
        setLoading(false)
        return
      }

      setUserContext(result)
      setError(null)
    } catch (error) {
      console.error("FirstVisit: Error loading user data:", error)
      setError("Failed to load user data. Please try refreshing the page.")
    } finally {
      setLoading(false)
    }
  }

  const handleStartForm = () => {
    console.log("FirstVisit: Starting form")
    setShowForm(true)
  }

  const handleFormComplete = (formData: any) => {
    console.log("FirstVisit: Form completed:", formData)
    setCompletedForm(formData)
    setShowForm(false)
  }

  const handleStartNew = () => {
    console.log("FirstVisit: Starting new form")
    setCompletedForm(null)
    setShowForm(false)
  }

  const handleScheduleAppointment = () => {
    // Navigate to appointments page with pre-filled client info
    const clientInfo = completedForm?.client
    const queryParams = new URLSearchParams({
      client_name: `${clientInfo?.first_name || ""} ${clientInfo?.last_name || ""}`.trim(),
      treatment: completedForm?.treatment?.name || "",
      location_id: completedForm?.location_id || "",
    })

    router.push(`/appointments?${queryParams.toString()}`)
  }

  // Show loading state
  if (loading) {
    return (
      <DashboardLayout currentPath="/first-visit">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
            <p className="mt-2 text-gray-600">Loading first visit system...</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  // Show error state for access denied or other issues
  if (error) {
    return (
      <DashboardLayout currentPath="/first-visit">
        <div className="space-y-6">
          <div className="space-y-2">
            <h1 className="text-2xl font-bold tracking-tight md:text-3xl">First Visit Form</h1>
            <p className="text-muted-foreground">
              Complete intake forms for new clients and manage their first visit experience.
            </p>
          </div>

          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Access Requirements
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div>
                  <h4 className="font-medium mb-2">Who can use First Visit Forms:</h4>
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        <UserCheck className="h-3 w-3 mr-1" />
                        Aestheticians
                      </Badge>
                      <span className="text-sm text-gray-600">Can complete forms for their assigned location</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        <UserCheck className="h-3 w-3 mr-1" />
                        Consultants
                      </Badge>
                      <span className="text-sm text-gray-600">Can complete forms for their assigned location</span>
                    </div>
                  </div>
                </div>

                <div>
                  <h4 className="font-medium mb-2">Why this restriction exists:</h4>
                  <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                    <li>First visit forms must be associated with a specific location</li>
                    <li>Staff members work at specific locations and handle client intake</li>
                    <li>Admin and office users manage multiple locations and don't perform direct client services</li>
                    <li>This ensures accurate location tracking and staff accountability</li>
                  </ul>
                </div>

                {userContext?.profile?.role && (
                  <div className="bg-blue-50 p-4 rounded-lg">
                    <h4 className="font-medium text-blue-800 mb-2">Your Current Role:</h4>
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="bg-white capitalize">
                        {userContext.profile.role}
                      </Badge>
                      <span className="text-sm text-blue-700">
                        {userContext.profile.role === "admin" && "System administrator with full access"}
                        {userContext.profile.role === "office" && "Office manager with multi-location oversight"}
                        {userContext.profile.role === "aesthetician" && "Licensed aesthetician providing treatments"}
                        {userContext.profile.role === "consultant" && "Treatment consultant and client advisor"}
                      </span>
                    </div>
                  </div>
                )}

                <div className="bg-gray-50 p-4 rounded-lg">
                  <h4 className="font-medium mb-2">Need access?</h4>
                  <p className="text-sm text-gray-600">
                    If you need to complete first visit forms, please contact your system administrator to:
                  </p>
                  <ul className="text-sm text-gray-600 mt-2 space-y-1 list-disc list-inside ml-4">
                    <li>Update your role to aesthetician or consultant</li>
                    <li>Assign you to a specific location</li>
                    <li>Verify your permissions are configured correctly</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </DashboardLayout>
    )
  }

  // Show form completion state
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
                    <strong>Client:</strong> {completedForm.client?.first_name} {completedForm.client?.last_name}
                  </p>
                  <p>
                    <strong>Treatment:</strong> {completedForm.treatment?.name}
                  </p>
                  <p>
                    <strong>Location:</strong> {userContext.currentLocation.name}
                  </p>
                  <p>
                    <strong>Staff Member:</strong> {userContext.profile.first_name} {userContext.profile.last_name}
                  </p>
                  {completedForm.addons && completedForm.addons.length > 0 && (
                    <p>
                      <strong>Add-ons:</strong> {completedForm.addons.map((addon: any) => addon.name).join(", ")}
                    </p>
                  )}
                  <p>
                    <strong>Total Amount:</strong> ${completedForm.total || 0}
                  </p>
                  <p>
                    <strong>Completed:</strong> {new Date().toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <p className="text-gray-600">
                  The first visit form has been saved successfully. The client information and treatment preferences
                  have been recorded for {userContext.currentLocation.name}.
                </p>

                <Alert className="text-left">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Next Steps:</strong> The client is now in the system as a lead. You can schedule their
                    appointment or they will need to sign a membership contract for future treatments.
                  </AlertDescription>
                </Alert>

                <div className="flex flex-col sm:flex-row gap-3 justify-center">
                  <button
                    onClick={handleScheduleAppointment}
                    className="h-12 bg-green-500 hover:bg-green-600 text-white rounded-lg px-4 py-2 flex items-center justify-center gap-2 transition-colors"
                  >
                    <Calendar className="w-4 h-4" />
                    Schedule Appointment
                  </button>
                  <button
                    onClick={handleStartNew}
                    className="h-12 bg-blue-500 hover:bg-blue-600 text-white rounded-lg px-4 py-2 flex items-center justify-center gap-2 transition-colors"
                  >
                    <Users className="w-4 h-4" />
                    Start New Form
                  </button>
                  <button
                    onClick={() => router.push("/clients")}
                    className="h-12 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg px-4 py-2 flex items-center justify-center gap-2 transition-colors"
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

  // Show active form
  if (showForm && userContext?.currentLocation) {
    return (
      <DashboardLayout currentPath="/first-visit">
        <div className="mb-4">
          <button
            onClick={() => setShowForm(false)}
            className="h-12 bg-gray-200 hover:bg-gray-300 text-gray-800 rounded-lg px-4 py-2 flex items-center gap-2 transition-colors"
          >
            <Clock className="w-4 h-4" />
            Back to Overview
          </button>
        </div>
        <FirstVisitForm
          locationId={userContext.currentLocation.id}
          staffMemberId={userContext.user.id}
          onComplete={handleFormComplete}
        />
      </DashboardLayout>
    )
  }

  // Show main first visit page for authorized users
  if (!userContext) {
    return (
      <DashboardLayout currentPath="/first-visit">
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <AlertCircle className="h-8 w-8 text-amber-500 mx-auto mb-4" />
            <p className="text-gray-600">Unable to load user context</p>
          </div>
        </div>
      </DashboardLayout>
    )
  }

  return (
    <DashboardLayout currentPath="/first-visit">
      <div className="max-w-4xl mx-auto">
        <div className="mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold mb-2">First Visit Form</h1>
          <p className="text-gray-600">
            Complete intake forms for new clients visiting {userContext.currentLocation?.name}
          </p>
          <div className="flex items-center gap-2 mt-2">
            <Badge variant="secondary" className="bg-blue-100 text-blue-800 capitalize">
              {userContext.profile.role}
            </Badge>
            <Badge variant="outline">{userContext.currentLocation?.name}</Badge>
          </div>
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
                    <h4 className="font-medium">Treatment & Add-ons Selection</h4>
                    <p className="text-sm text-gray-600">
                      Choose treatment and available add-ons for first-time clients
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">
                    2
                  </div>
                  <div>
                    <h4 className="font-medium">Client Information</h4>
                    <p className="text-sm text-gray-600">Collect contact details and personal information</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">
                    3
                  </div>
                  <div>
                    <h4 className="font-medium">Medical History</h4>
                    <p className="text-sm text-gray-600">Complete medical questionnaire and health screening</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">
                    4
                  </div>
                  <div>
                    <h4 className="font-medium">Treatment Preferences</h4>
                    <p className="text-sm text-gray-600">Set goals and communication preferences</p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-sm font-semibold">
                    5
                  </div>
                  <div>
                    <h4 className="font-medium">Consent & Signature</h4>
                    <p className="text-sm text-gray-600">Review details and obtain digital consent</p>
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
                    {userContext.profile?.first_name && userContext.profile?.last_name
                      ? `${userContext.profile.first_name} ${userContext.profile.last_name}`
                      : userContext.user?.email || "Unknown User"}
                  </p>
                  <div className="flex items-center gap-2 mt-1">
                    <Badge variant="secondary" className="capitalize text-xs">
                      {userContext.profile?.role}
                    </Badge>
                    <Badge variant="outline" className="text-xs">
                      Location Staff
                    </Badge>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-600">Location</label>
                  <p className="font-medium">{userContext.currentLocation?.name}</p>
                  {userContext.currentLocation?.city && (
                    <p className="text-sm text-gray-500">{userContext.currentLocation.city}</p>
                  )}
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-600">Date & Time</label>
                  <p className="font-medium">{new Date().toLocaleString()}</p>
                </div>
              </div>

              <button
                onClick={handleStartForm}
                className="w-full h-12 text-base bg-blue-500 hover:bg-blue-600 text-white rounded-lg flex items-center justify-center gap-2 transition-colors"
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
                  <strong>Step 1:</strong> Staff member selects the treatment and available add-ons for the client
                </li>
                <li>
                  <strong>Step 2:</strong> Collect client contact information and personal details
                </li>
                <li>
                  <strong>Step 3:</strong> Hand the iPad to the client to complete medical history and health screening
                </li>
                <li>
                  <strong>Step 4:</strong> Client sets treatment goals and communication preferences
                </li>
                <li>
                  <strong>Step 5:</strong> Review all information with the client and obtain digital signature for
                  consent
                </li>
                <li>
                  <strong>Important:</strong> Add-on services are available for all first-visit clients since they are
                  considered leads
                </li>
                <li>
                  <strong>Note:</strong> After completing the form, clients can schedule their appointment or will need
                  to sign a membership contract for future treatments
                </li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* First Visit Special Info */}
        <Card className="mt-6 border-green-200 bg-green-50">
          <CardHeader>
            <CardTitle className="text-green-800 flex items-center gap-2">
              <Shield className="h-5 w-5" />
              First Visit Special
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-green-700 space-y-2">
              <p>
                <strong>All clients using this form are treated as leads</strong> and are eligible for add-on services
                during their first visit.
              </p>
              <p>
                This form is specifically designed for first-time clients who haven't signed a membership contract yet.
                After their first visit, they can either:
              </p>
              <ul className="list-disc list-inside ml-4 space-y-1">
                <li>Schedule individual appointments as needed</li>
                <li>Sign a membership contract for ongoing treatments</li>
                <li>Become a regular member with different pricing and form processes</li>
              </ul>
            </div>
          </CardContent>
        </Card>

        {/* Location Assignment Info */}
        <Card className="mt-6 border-blue-200 bg-blue-50">
          <CardHeader>
            <CardTitle className="text-blue-800 flex items-center gap-2">
              <Shield className="h-5 w-5" />
              Location Assignment
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-sm text-blue-700 space-y-2">
              <p>
                <strong>You are assigned to:</strong> {userContext.currentLocation?.name}
              </p>
              <p>
                All first visit forms you complete will be automatically associated with this location. This ensures
                proper tracking and accountability for client intake processes.
              </p>
              {userContext.currentLocation?.address && (
                <p>
                  <strong>Location Address:</strong> {userContext.currentLocation.address}
                  {userContext.currentLocation.city && `, ${userContext.currentLocation.city}`}
                  {userContext.currentLocation.state && `, ${userContext.currentLocation.state}`}
                </p>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Debug Information (only in development) */}
        {process.env.NODE_ENV === "development" && (
          <Card className="mt-6 border-amber-200 bg-amber-50">
            <CardHeader>
              <CardTitle className="text-amber-800">Debug Information</CardTitle>
            </CardHeader>
            <CardContent>
              <pre className="text-xs text-amber-700 overflow-auto">
                {JSON.stringify(
                  {
                    userRole: userContext.profile?.role,
                    currentLocation: userContext.currentLocation?.name,
                    locationId: userContext.currentLocation?.id,
                    isAllLocations: userContext.currentLocation?.isAllLocations,
                    needsLocationSelection: userContext.needsLocationSelection,
                    availableLocations: userContext.availableLocations?.length,
                  },
                  null,
                  2,
                )}
              </pre>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  )
}
