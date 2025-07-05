"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  User,
  Heart,
  Scissors,
  Plus,
  CheckCircle,
  ArrowLeft,
  ArrowRight,
  Calendar,
  FileText,
  DollarSign,
  AlertCircle,
} from "lucide-react"
import {
  getAllTreatments,
  getTreatmentAddons,
  findClient,
  createClient,
  createFirstVisitForm,
  type Treatment,
  type TreatmentAddon,
  type Client,
} from "@/lib/treatments"
import { getCurrentUserWithProfile } from "@/lib/user"

interface FormData {
  // Client Information
  firstName: string
  lastName: string
  email: string
  phone: string
  dateOfBirth: string
  address: string
  city: string
  state: string
  zipCode: string
  emergencyContactName: string
  emergencyContactPhone: string

  // Medical Information
  medicalConditions: string
  medications: string
  allergies: string
  skinType: string
  skinConcerns: string
  previousTreatments: string
  treatmentGoals: string

  // Treatment Selection
  selectedTreatments: string[]
  selectedAddons: string[]

  // Consent
  consentGiven: boolean

  // Notes
  notes: string
}

const initialFormData: FormData = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  dateOfBirth: "",
  address: "",
  city: "",
  state: "",
  zipCode: "",
  emergencyContactName: "",
  emergencyContactPhone: "",
  medicalConditions: "",
  medications: "",
  allergies: "",
  skinType: "",
  skinConcerns: "",
  previousTreatments: "",
  treatmentGoals: "",
  selectedTreatments: [],
  selectedAddons: [],
  consentGiven: false,
  notes: "",
}

const steps = [
  { id: 1, name: "Client Info", icon: User },
  { id: 2, name: "Medical Info", icon: Heart },
  { id: 3, name: "Treatments", icon: Scissors },
  { id: 4, name: "Complete", icon: CheckCircle },
]

export function FirstVisitForm() {
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [existingClient, setExistingClient] = useState<Client | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [userContext, setUserContext] = useState<any>(null)

  useEffect(() => {
    async function loadData() {
      try {
        const [treatmentsData, addonsData, userContextData] = await Promise.all([
          getAllTreatments(),
          getTreatmentAddons(),
          getCurrentUserWithProfile(),
        ])

        setTreatments(treatmentsData)
        setAddons(addonsData)
        setUserContext(userContextData)
      } catch (error) {
        console.error("Error loading data:", error)
        setError("Failed to load form data")
      }
    }

    loadData()
  }, [])

  const updateFormData = (field: keyof FormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const handleClientLookup = async () => {
    if (!formData.email) return

    setLoading(true)
    try {
      const client = await findClient(formData.email, formData.phone)
      if (client) {
        setExistingClient(client)
        setFormData((prev) => ({
          ...prev,
          firstName: client.first_name,
          lastName: client.last_name,
          email: client.email,
          phone: client.phone,
          dateOfBirth: client.date_of_birth || "",
          address: client.address || "",
          city: client.city || "",
          state: client.state || "",
          zipCode: client.zip_code || "",
          emergencyContactName: client.emergency_contact_name || "",
          emergencyContactPhone: client.emergency_contact_phone || "",
          medicalConditions: client.medical_conditions || "",
          medications: client.medications || "",
          allergies: client.allergies || "",
          skinType: client.skin_type || "",
          skinConcerns: client.skin_concerns || "",
          previousTreatments: client.previous_treatments || "",
        }))
      }
    } catch (error) {
      console.error("Error looking up client:", error)
    } finally {
      setLoading(false)
    }
  }

  const calculateTotal = () => {
    const treatmentTotal = formData.selectedTreatments.reduce((sum, treatmentId) => {
      const treatment = treatments.find((t) => t.id === treatmentId)
      return sum + (treatment?.price || 0)
    }, 0)

    const addonTotal = formData.selectedAddons.reduce((sum, addonId) => {
      const addon = addons.find((a) => a.id === addonId)
      return sum + (addon?.price || 0)
    }, 0)

    return treatmentTotal + addonTotal
  }

  const handleSubmit = async () => {
    if (!userContext?.currentLocation || !userContext?.profile) {
      setError("User context not available")
      return
    }

    setLoading(true)
    setError(null)

    try {
      let clientId = existingClient?.id

      // Create new client if doesn't exist
      if (!clientId) {
        const newClient = await createClient({
          first_name: formData.firstName,
          last_name: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          date_of_birth: formData.dateOfBirth || undefined,
          address: formData.address || undefined,
          city: formData.city || undefined,
          state: formData.state || undefined,
          zip_code: formData.zipCode || undefined,
          emergency_contact_name: formData.emergencyContactName || undefined,
          emergency_contact_phone: formData.emergencyContactPhone || undefined,
          medical_conditions: formData.medicalConditions || undefined,
          medications: formData.medications || undefined,
          allergies: formData.allergies || undefined,
          skin_type: formData.skinType || undefined,
          skin_concerns: formData.skinConcerns || undefined,
          previous_treatments: formData.previousTreatments || undefined,
        })

        if (!newClient) {
          throw new Error("Failed to create client")
        }

        clientId = newClient.id
      }

      // Create first visit form
      const firstVisitForm = await createFirstVisitForm({
        client_id: clientId,
        location_id: userContext.currentLocation.id,
        staff_id: userContext.profile.id,
        medical_conditions: formData.medicalConditions || undefined,
        medications: formData.medications || undefined,
        allergies: formData.allergies || undefined,
        skin_type: formData.skinType || undefined,
        skin_concerns: formData.skinConcerns || undefined,
        previous_treatments: formData.previousTreatments || undefined,
        treatment_goals: formData.treatmentGoals || undefined,
        selected_treatments: formData.selectedTreatments,
        selected_addons: formData.selectedAddons,
        total_amount: calculateTotal(),
        consent_given: formData.consentGiven,
        status: "completed",
        notes: formData.notes || undefined,
      })

      if (!firstVisitForm) {
        throw new Error("Failed to create first visit form")
      }

      setSuccess(true)
      setCurrentStep(4)
    } catch (error) {
      console.error("Error submitting form:", error)
      setError("Failed to submit form. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const nextStep = () => {
    if (currentStep < 4) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const canProceed = () => {
    switch (currentStep) {
      case 1:
        return formData.firstName && formData.lastName && formData.email && formData.phone
      case 2:
        return true // Medical info is optional but recommended
      case 3:
        return formData.selectedTreatments.length > 0 && formData.consentGiven
      default:
        return false
    }
  }

  if (success) {
    return (
      <div className="max-w-2xl mx-auto p-4">
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl text-green-700">Form Completed Successfully!</CardTitle>
            <CardDescription>The first visit form has been submitted and saved to the client's record.</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold mb-2">Summary</h3>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Client:</span>
                  <span>
                    {formData.firstName} {formData.lastName}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Email:</span>
                  <span>{formData.email}</span>
                </div>
                <div className="flex justify-between">
                  <span>Treatments Selected:</span>
                  <span>{formData.selectedTreatments.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Add-ons Selected:</span>
                  <span>{formData.selectedAddons.length}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-semibold">
                  <span>Total Amount:</span>
                  <span>${calculateTotal().toFixed(2)}</span>
                </div>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <Button onClick={() => (window.location.href = "/clients")} className="flex-1">
                <User className="w-4 h-4 mr-2" />
                View Client Record
              </Button>
              <Button onClick={() => (window.location.href = "/appointments")} variant="outline" className="flex-1">
                <Calendar className="w-4 h-4 mr-2" />
                Schedule Appointment
              </Button>
              <Button
                onClick={() => {
                  setFormData(initialFormData)
                  setCurrentStep(1)
                  setSuccess(false)
                  setExistingClient(null)
                }}
                variant="outline"
                className="flex-1"
              >
                <FileText className="w-4 h-4 mr-2" />
                New Form
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-4">
      {/* Progress Bar */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          {steps.map((step, index) => {
            const Icon = step.icon
            const isActive = currentStep === step.id
            const isCompleted = currentStep > step.id

            return (
              <div key={step.id} className="flex items-center">
                <div
                  className={`
                  flex items-center justify-center w-10 h-10 rounded-full border-2 transition-colors
                  ${
                    isActive
                      ? "border-blue-500 bg-blue-500 text-white"
                      : isCompleted
                        ? "border-green-500 bg-green-500 text-white"
                        : "border-gray-300 bg-white text-gray-400"
                  }
                `}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <span
                  className={`ml-2 text-sm font-medium hidden sm:block ${
                    isActive ? "text-blue-600" : isCompleted ? "text-green-600" : "text-gray-500"
                  }`}
                >
                  {step.name}
                </span>
                {index < steps.length - 1 && (
                  <div className={`w-8 sm:w-16 h-0.5 mx-2 sm:mx-4 ${isCompleted ? "bg-green-500" : "bg-gray-300"}`} />
                )}
              </div>
            )
          })}
        </div>
        <Progress value={(currentStep / steps.length) * 100} className="h-2" />
      </div>

      {error && (
        <Alert className="mb-6" variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {/* Step 1: Client Information */}
      {currentStep === 1 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <User className="w-5 h-5" />
              Client Information
            </CardTitle>
            <CardDescription>
              Enter the client's basic information. We'll check if they're already in our system.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {existingClient && (
              <Alert>
                <CheckCircle className="h-4 w-4" />
                <AlertDescription>
                  Existing client found! Information has been pre-filled from their record.
                </AlertDescription>
              </Alert>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="firstName">First Name *</Label>
                <Input
                  id="firstName"
                  value={formData.firstName}
                  onChange={(e) => updateFormData("firstName", e.target.value)}
                  className="form-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="lastName">Last Name *</Label>
                <Input
                  id="lastName"
                  value={formData.lastName}
                  onChange={(e) => updateFormData("lastName", e.target.value)}
                  className="form-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="email">Email Address *</Label>
                <div className="flex gap-2">
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateFormData("email", e.target.value)}
                    onBlur={handleClientLookup}
                    className="form-input"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleClientLookup}
                    disabled={!formData.email || loading}
                    className="flex-shrink-0 bg-transparent"
                  >
                    {loading ? "..." : "Check"}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="phone">Phone Number *</Label>
                <Input
                  id="phone"
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => updateFormData("phone", e.target.value)}
                  className="form-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="dateOfBirth">Date of Birth</Label>
                <Input
                  id="dateOfBirth"
                  type="date"
                  value={formData.dateOfBirth}
                  onChange={(e) => updateFormData("dateOfBirth", e.target.value)}
                  className="form-input"
                />
              </div>
              <div className="space-y-2 sm:col-span-2">
                <Label htmlFor="address">Address</Label>
                <Input
                  id="address"
                  value={formData.address}
                  onChange={(e) => updateFormData("address", e.target.value)}
                  className="form-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="city">City</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => updateFormData("city", e.target.value)}
                  className="form-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="state">State</Label>
                <Input
                  id="state"
                  value={formData.state}
                  onChange={(e) => updateFormData("state", e.target.value)}
                  className="form-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="zipCode">ZIP Code</Label>
                <Input
                  id="zipCode"
                  value={formData.zipCode}
                  onChange={(e) => updateFormData("zipCode", e.target.value)}
                  className="form-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="emergencyContactName">Emergency Contact Name</Label>
                <Input
                  id="emergencyContactName"
                  value={formData.emergencyContactName}
                  onChange={(e) => updateFormData("emergencyContactName", e.target.value)}
                  className="form-input"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="emergencyContactPhone">Emergency Contact Phone</Label>
                <Input
                  id="emergencyContactPhone"
                  type="tel"
                  value={formData.emergencyContactPhone}
                  onChange={(e) => updateFormData("emergencyContactPhone", e.target.value)}
                  className="form-input"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Medical Information */}
      {currentStep === 2 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Heart className="w-5 h-5" />
              Medical Information
            </CardTitle>
            <CardDescription>
              Please provide medical history and skin information to ensure safe and effective treatments.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="medicalConditions">Medical Conditions</Label>
                <Textarea
                  id="medicalConditions"
                  value={formData.medicalConditions}
                  onChange={(e) => updateFormData("medicalConditions", e.target.value)}
                  placeholder="List any medical conditions, surgeries, or health concerns..."
                  className="min-h-[100px]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="medications">Current Medications</Label>
                <Textarea
                  id="medications"
                  value={formData.medications}
                  onChange={(e) => updateFormData("medications", e.target.value)}
                  placeholder="List all current medications, supplements, and topical treatments..."
                  className="min-h-[100px]"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="allergies">Allergies & Sensitivities</Label>
              <Textarea
                id="allergies"
                value={formData.allergies}
                onChange={(e) => updateFormData("allergies", e.target.value)}
                placeholder="List any known allergies or sensitivities to products, ingredients, or materials..."
                className="min-h-[80px]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="skinType">Skin Type</Label>
                <Textarea
                  id="skinType"
                  value={formData.skinType}
                  onChange={(e) => updateFormData("skinType", e.target.value)}
                  placeholder="Describe your skin type (oily, dry, combination, sensitive, etc.)..."
                  className="min-h-[80px]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="skinConcerns">Skin Concerns</Label>
                <Textarea
                  id="skinConcerns"
                  value={formData.skinConcerns}
                  onChange={(e) => updateFormData("skinConcerns", e.target.value)}
                  placeholder="What skin concerns would you like to address? (acne, aging, pigmentation, etc.)..."
                  className="min-h-[80px]"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2">
                <Label htmlFor="previousTreatments">Previous Treatments</Label>
                <Textarea
                  id="previousTreatments"
                  value={formData.previousTreatments}
                  onChange={(e) => updateFormData("previousTreatments", e.target.value)}
                  placeholder="List any previous aesthetic treatments, procedures, or professional skincare..."
                  className="min-h-[80px]"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="treatmentGoals">Treatment Goals</Label>
                <Textarea
                  id="treatmentGoals"
                  value={formData.treatmentGoals}
                  onChange={(e) => updateFormData("treatmentGoals", e.target.value)}
                  placeholder="What are your goals for treatment? What results are you hoping to achieve?..."
                  className="min-h-[80px]"
                />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 3: Treatment Selection */}
      {currentStep === 3 && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scissors className="w-5 h-5" />
                Treatment Selection
              </CardTitle>
              <CardDescription>Select the treatments and add-ons for this first visit consultation.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Treatments */}
              <div>
                <h3 className="text-lg font-semibold mb-4">Available Treatments</h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {treatments.map((treatment) => (
                    <div
                      key={treatment.id}
                      className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                        formData.selectedTreatments.includes(treatment.id)
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                      onClick={() => {
                        const isSelected = formData.selectedTreatments.includes(treatment.id)
                        if (isSelected) {
                          updateFormData(
                            "selectedTreatments",
                            formData.selectedTreatments.filter((id) => id !== treatment.id),
                          )
                        } else {
                          updateFormData("selectedTreatments", [...formData.selectedTreatments, treatment.id])
                        }
                      }}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium">{treatment.name}</h4>
                          <p className="text-sm text-gray-600 mt-1">{treatment.description}</p>
                          <div className="flex items-center gap-2 mt-2">
                            <Badge variant="outline" className="text-xs">
                              {treatment.duration_minutes} min
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              {treatment.category}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <div className="font-semibold">${treatment.price}</div>
                          <Checkbox
                            checked={formData.selectedTreatments.includes(treatment.id)}
                            readOnly
                            className="mt-2"
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add-ons - Always visible for first visit forms */}
              <div>
                <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
                  <Plus className="w-5 h-5" />
                  Available Add-ons
                  <Badge variant="secondary" className="text-xs">
                    Always Available
                  </Badge>
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {addons.map((addon) => (
                    <div
                      key={addon.id}
                      className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                        formData.selectedAddons.includes(addon.id)
                          ? "border-green-500 bg-green-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                      onClick={() => {
                        const isSelected = formData.selectedAddons.includes(addon.id)
                        if (isSelected) {
                          updateFormData(
                            "selectedAddons",
                            formData.selectedAddons.filter((id) => id !== addon.id),
                          )
                        } else {
                          updateFormData("selectedAddons", [...formData.selectedAddons, addon.id])
                        }
                      }}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <h4 className="font-medium">{addon.name}</h4>
                          <p className="text-sm text-gray-600 mt-1">{addon.description}</p>
                          <Badge variant="outline" className="text-xs mt-2">
                            {addon.category}
                          </Badge>
                        </div>
                        <div className="text-right ml-4">
                          <div className="font-semibold">${addon.price}</div>
                          <Checkbox checked={formData.selectedAddons.includes(addon.id)} readOnly className="mt-2" />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Total - Sticky on mobile */}
              <div className="sticky bottom-0 bg-white border-t pt-4 mt-6">
                <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
                  <div>
                    <div className="text-sm text-gray-600">
                      {formData.selectedTreatments.length} treatment(s), {formData.selectedAddons.length} add-on(s)
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-2xl font-bold flex items-center gap-1">
                      <DollarSign className="w-5 h-5" />
                      {calculateTotal().toFixed(2)}
                    </div>
                  </div>
                </div>
              </div>

              {/* Consent */}
              <div className="space-y-4">
                <Separator />
                <div className="flex items-start space-x-3">
                  <Checkbox
                    id="consent"
                    checked={formData.consentGiven}
                    onCheckedChange={(checked) => updateFormData("consentGiven", checked)}
                  />
                  <div className="space-y-1">
                    <Label
                      htmlFor="consent"
                      className="text-sm font-medium leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
                    >
                      I consent to the selected treatments and add-ons *
                    </Label>
                    <p className="text-xs text-gray-600">
                      I understand the treatments selected, their benefits and potential risks, and I consent to proceed
                      with the consultation and any recommended treatments.
                    </p>
                  </div>
                </div>
              </div>

              {/* Notes */}
              <div className="space-y-2">
                <Label htmlFor="notes">Additional Notes</Label>
                <Textarea
                  id="notes"
                  value={formData.notes}
                  onChange={(e) => updateFormData("notes", e.target.value)}
                  placeholder="Any additional notes or special requests..."
                  className="min-h-[80px]"
                />
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Navigation Buttons */}
      {currentStep < 4 && (
        <div className="flex justify-between pt-6">
          <Button
            variant="outline"
            onClick={prevStep}
            disabled={currentStep === 1}
            className="flex items-center gap-2 bg-transparent"
          >
            <ArrowLeft className="w-4 h-4" />
            Previous
          </Button>

          {currentStep === 3 ? (
            <Button onClick={handleSubmit} disabled={!canProceed() || loading} className="flex items-center gap-2">
              {loading ? "Submitting..." : "Complete Form"}
              <CheckCircle className="w-4 h-4" />
            </Button>
          ) : (
            <Button onClick={nextStep} disabled={!canProceed()} className="flex items-center gap-2">
              Next
              <ArrowRight className="w-4 h-4" />
            </Button>
          )}
        </div>
      )}
    </div>
  )
}
