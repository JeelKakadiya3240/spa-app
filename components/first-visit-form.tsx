"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Progress } from "@/components/ui/progress"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { CheckCircle, User, FileText, Stethoscope, CreditCard, ArrowLeft, ArrowRight } from "lucide-react"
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

interface FirstVisitFormProps {
  className?: string
}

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
  skinConcerns: string
  previousTreatments: string
  treatmentGoals: string

  // Treatment Selection
  selectedTreatments: string[]
  selectedAddons: string[]

  // Consent
  consentGiven: boolean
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
  skinConcerns: "",
  previousTreatments: "",
  treatmentGoals: "",
  selectedTreatments: [],
  selectedAddons: [],
  consentGiven: false,
  notes: "",
}

export function FirstVisitForm({ className }: FirstVisitFormProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [formData, setFormData] = useState<FormData>(initialFormData)
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [existingClient, setExistingClient] = useState<Client | null>(null)
  const [userContext, setUserContext] = useState<any>(null)
  const [completionData, setCompletionData] = useState<any>(null)

  const totalSteps = 4
  const progress = (currentStep / totalSteps) * 100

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

  // Auto-detect existing client when email or phone changes
  useEffect(() => {
    async function checkExistingClient() {
      if (formData.email && formData.phone) {
        try {
          const client = await findClient(formData.email, formData.phone)
          if (client) {
            setExistingClient(client)
            // Pre-fill form with existing client data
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
            }))
          } else {
            setExistingClient(null)
          }
        } catch (error) {
          console.error("Error checking existing client:", error)
        }
      }
    }

    const timeoutId = setTimeout(checkExistingClient, 500)
    return () => clearTimeout(timeoutId)
  }, [formData.email, formData.phone])

  const updateFormData = (field: keyof FormData, value: any) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
  }

  const toggleTreatment = (treatmentId: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedTreatments: prev.selectedTreatments.includes(treatmentId)
        ? prev.selectedTreatments.filter((id) => id !== treatmentId)
        : [...prev.selectedTreatments, treatmentId],
    }))
  }

  const toggleAddon = (addonId: string) => {
    setFormData((prev) => ({
      ...prev,
      selectedAddons: prev.selectedAddons.includes(addonId)
        ? prev.selectedAddons.filter((id) => id !== addonId)
        : [...prev.selectedAddons, addonId],
    }))
  }

  const calculateTotal = () => {
    const treatmentTotal = treatments
      .filter((t) => formData.selectedTreatments.includes(t.id))
      .reduce((sum, t) => sum + t.price, 0)

    const addonTotal = addons.filter((a) => formData.selectedAddons.includes(a.id)).reduce((sum, a) => sum + a.price, 0)

    return treatmentTotal + addonTotal
  }

  const canProceedToNextStep = () => {
    switch (currentStep) {
      case 1:
        return formData.firstName && formData.lastName && formData.email && formData.phone
      case 2:
        return true // Medical info is optional
      case 3:
        return formData.selectedTreatments.length > 0
      case 4:
        return formData.consentGiven
      default:
        return false
    }
  }

  const handleSubmit = async () => {
    if (!userContext?.currentLocation) {
      setError("No location selected")
      return
    }

    setLoading(true)
    setError(null)

    try {
      // Create or update client
      let clientId = existingClient?.id

      if (!clientId) {
        const newClient = await createClient({
          first_name: formData.firstName,
          last_name: formData.lastName,
          email: formData.email,
          phone: formData.phone,
          date_of_birth: formData.dateOfBirth || null,
          address: formData.address || null,
          city: formData.city || null,
          state: formData.state || null,
          zip_code: formData.zipCode || null,
          emergency_contact_name: formData.emergencyContactName || null,
          emergency_contact_phone: formData.emergencyContactPhone || null,
          location_id: userContext.currentLocation.id,
        })

        if (!newClient) {
          throw new Error("Failed to create client")
        }

        clientId = newClient.id
      }

      // Create first visit form
      const formResult = await createFirstVisitForm({
        client_id: clientId,
        location_id: userContext.currentLocation.id,
        medical_conditions: formData.medicalConditions || null,
        medications: formData.medications || null,
        allergies: formData.allergies || null,
        skin_concerns: formData.skinConcerns || null,
        previous_treatments: formData.previousTreatments || null,
        treatment_goals: formData.treatmentGoals || null,
        selected_treatments: formData.selectedTreatments,
        selected_addons: formData.selectedAddons,
        total_amount: calculateTotal(),
        notes: formData.notes || null,
        consent_given: formData.consentGiven,
        created_by: userContext.user.id,
      })

      if (!formResult) {
        throw new Error("Failed to create first visit form")
      }

      // Prepare completion data
      const selectedTreatmentNames = treatments
        .filter((t) => formData.selectedTreatments.includes(t.id))
        .map((t) => t.name)

      const selectedAddonNames = addons
        .filter((a) => formData.selectedAddons.includes(a.id))
        .map((a) => ({ name: a.name, price: a.price }))

      setCompletionData({
        clientName: `${formData.firstName} ${formData.lastName}`,
        treatments: selectedTreatmentNames,
        addons: selectedAddonNames,
        total: calculateTotal(),
        formId: formResult.id,
      })

      setSuccess(true)
    } catch (error) {
      console.error("Error submitting form:", error)
      setError("Failed to submit form. Please try again.")
    } finally {
      setLoading(false)
    }
  }

  const nextStep = () => {
    if (canProceedToNextStep() && currentStep < totalSteps) {
      setCurrentStep(currentStep + 1)
    }
  }

  const prevStep = () => {
    if (currentStep > 1) {
      setCurrentStep(currentStep - 1)
    }
  }

  const resetForm = () => {
    setFormData(initialFormData)
    setCurrentStep(1)
    setSuccess(false)
    setError(null)
    setExistingClient(null)
    setCompletionData(null)
  }

  if (success && completionData) {
    return (
      <div className={`max-w-2xl mx-auto p-6 ${className}`}>
        <Card>
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mb-4">
              <CheckCircle className="w-8 h-8 text-green-600" />
            </div>
            <CardTitle className="text-2xl text-green-700">Form Completed Successfully!</CardTitle>
            <CardDescription>First visit form has been submitted for {completionData.clientName}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Summary */}
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold mb-3">Visit Summary</h3>

              {completionData.treatments.length > 0 && (
                <div className="mb-4">
                  <h4 className="font-medium text-sm text-gray-700 mb-2">Selected Treatments:</h4>
                  <ul className="list-disc list-inside text-sm text-gray-600 space-y-1">
                    {completionData.treatments.map((treatment: string, index: number) => (
                      <li key={index}>{treatment}</li>
                    ))}
                  </ul>
                </div>
              )}

              {completionData.addons.length > 0 && (
                <div className="mb-4">
                  <h4 className="font-medium text-sm text-gray-700 mb-2">Selected Add-ons:</h4>
                  <ul className="space-y-1">
                    {completionData.addons.map((addon: any, index: number) => (
                      <li key={index} className="flex justify-between text-sm text-gray-600">
                        <span>{addon.name}</span>
                        <span>${addon.price.toFixed(2)}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <Separator className="my-3" />
              <div className="flex justify-between font-semibold">
                <span>Total Amount:</span>
                <span>${completionData.total.toFixed(2)}</span>
              </div>
            </div>

            {/* Next Steps */}
            <div className="space-y-3">
              <h3 className="font-semibold">Next Steps:</h3>
              <div className="grid gap-3 md:grid-cols-3">
                <Button onClick={() => (window.location.href = "/appointments")} className="w-full">
                  Schedule Appointment
                </Button>
                <Button variant="outline" onClick={resetForm} className="w-full bg-transparent">
                  New First Visit
                </Button>
                <Button variant="outline" onClick={() => (window.location.href = "/clients")} className="w-full">
                  View Client Profile
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className={`max-w-4xl mx-auto p-4 md:p-6 ${className}`}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between mb-4">
            <div>
              <CardTitle className="text-2xl">First Visit Form</CardTitle>
              <CardDescription>
                Step {currentStep} of {totalSteps}
              </CardDescription>
            </div>
            <Badge variant="outline">{userContext?.currentLocation?.name || "Loading..."}</Badge>
          </div>
          <Progress value={progress} className="w-full" />
        </CardHeader>

        <CardContent className="space-y-6">
          {error && (
            <Alert variant="destructive">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {existingClient && currentStep === 1 && (
            <Alert>
              <AlertDescription>Existing client found! Information has been pre-filled.</AlertDescription>
            </Alert>
          )}

          {/* Step 1: Client Information */}
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="flex items-center space-x-2 mb-4">
                <User className="w-5 h-5" />
                <h3 className="text-lg font-semibold">Client Information</h3>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="firstName">First Name *</Label>
                  <Input
                    id="firstName"
                    value={formData.firstName}
                    onChange={(e) => updateFormData("firstName", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="lastName">Last Name *</Label>
                  <Input
                    id="lastName"
                    value={formData.lastName}
                    onChange={(e) => updateFormData("lastName", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={formData.email}
                    onChange={(e) => updateFormData("email", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone *</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => updateFormData("phone", e.target.value)}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="dateOfBirth">Date of Birth</Label>
                  <Input
                    id="dateOfBirth"
                    type="date"
                    value={formData.dateOfBirth}
                    onChange={(e) => updateFormData("dateOfBirth", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={formData.address}
                    onChange={(e) => updateFormData("address", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input id="city" value={formData.city} onChange={(e) => updateFormData("city", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input id="state" value={formData.state} onChange={(e) => updateFormData("state", e.target.value)} />
                </div>
                <div>
                  <Label htmlFor="zipCode">Zip Code</Label>
                  <Input
                    id="zipCode"
                    value={formData.zipCode}
                    onChange={(e) => updateFormData("zipCode", e.target.value)}
                  />
                </div>
              </div>

              <Separator />

              <div className="space-y-4">
                <h4 className="font-medium">Emergency Contact</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="emergencyContactName">Emergency Contact Name</Label>
                    <Input
                      id="emergencyContactName"
                      value={formData.emergencyContactName}
                      onChange={(e) => updateFormData("emergencyContactName", e.target.value)}
                    />
                  </div>
                  <div>
                    <Label htmlFor="emergencyContactPhone">Emergency Contact Phone</Label>
                    <Input
                      id="emergencyContactPhone"
                      type="tel"
                      value={formData.emergencyContactPhone}
                      onChange={(e) => updateFormData("emergencyContactPhone", e.target.value)}
                    />
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Step 2: Medical Information */}
          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="flex items-center space-x-2 mb-4">
                <FileText className="w-5 h-5" />
                <h3 className="text-lg font-semibold">Medical Information</h3>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="medicalConditions">Medical Conditions</Label>
                  <Textarea
                    id="medicalConditions"
                    value={formData.medicalConditions}
                    onChange={(e) => updateFormData("medicalConditions", e.target.value)}
                    placeholder="Please list any medical conditions..."
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="medications">Current Medications</Label>
                  <Textarea
                    id="medications"
                    value={formData.medications}
                    onChange={(e) => updateFormData("medications", e.target.value)}
                    placeholder="Please list any current medications..."
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="allergies">Allergies</Label>
                  <Textarea
                    id="allergies"
                    value={formData.allergies}
                    onChange={(e) => updateFormData("allergies", e.target.value)}
                    placeholder="Please list any known allergies..."
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="skinConcerns">Skin Concerns</Label>
                  <Textarea
                    id="skinConcerns"
                    value={formData.skinConcerns}
                    onChange={(e) => updateFormData("skinConcerns", e.target.value)}
                    placeholder="What skin concerns would you like to address?"
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="previousTreatments">Previous Treatments</Label>
                  <Textarea
                    id="previousTreatments"
                    value={formData.previousTreatments}
                    onChange={(e) => updateFormData("previousTreatments", e.target.value)}
                    placeholder="Have you had any previous aesthetic treatments?"
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="treatmentGoals">Treatment Goals</Label>
                  <Textarea
                    id="treatmentGoals"
                    value={formData.treatmentGoals}
                    onChange={(e) => updateFormData("treatmentGoals", e.target.value)}
                    placeholder="What are your goals for treatment?"
                    rows={3}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Step 3: Treatment Selection */}
          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center space-x-2">
                  <Stethoscope className="w-5 h-5" />
                  <h3 className="text-lg font-semibold">Treatment Selection</h3>
                </div>
                {/* Mobile sticky total */}
                <div className="md:hidden">
                  <Badge variant="secondary" className="text-lg px-3 py-1">
                    ${calculateTotal().toFixed(2)}
                  </Badge>
                </div>
              </div>

              {/* Treatments */}
              <div>
                <h4 className="font-medium mb-3">Available Treatments</h4>
                <div className="grid gap-3">
                  {treatments.map((treatment) => (
                    <div
                      key={treatment.id}
                      className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                        formData.selectedTreatments.includes(treatment.id)
                          ? "border-blue-500 bg-blue-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                      onClick={() => toggleTreatment(treatment.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-3">
                          <Checkbox
                            checked={formData.selectedTreatments.includes(treatment.id)}
                            onChange={() => toggleTreatment(treatment.id)}
                          />
                          <div>
                            <h5 className="font-medium">{treatment.name}</h5>
                            <p className="text-sm text-gray-600 mt-1">{treatment.description}</p>
                            <div className="flex items-center space-x-4 mt-2 text-sm text-gray-500">
                              <span>{treatment.duration} min</span>
                              <Badge variant="outline">{treatment.category}</Badge>
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">${treatment.price.toFixed(2)}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Add-ons - Always visible for first-visit forms */}
              <div>
                <h4 className="font-medium mb-3">Available Add-ons</h4>
                <div className="grid gap-3">
                  {addons.map((addon) => (
                    <div
                      key={addon.id}
                      className={`border rounded-lg p-4 cursor-pointer transition-colors ${
                        formData.selectedAddons.includes(addon.id)
                          ? "border-green-500 bg-green-50"
                          : "border-gray-200 hover:border-gray-300"
                      }`}
                      onClick={() => toggleAddon(addon.id)}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start space-x-3">
                          <Checkbox
                            checked={formData.selectedAddons.includes(addon.id)}
                            onChange={() => toggleAddon(addon.id)}
                          />
                          <div>
                            <h5 className="font-medium">{addon.name}</h5>
                            <p className="text-sm text-gray-600 mt-1">{addon.description}</p>
                            <Badge variant="outline" className="mt-2">
                              {addon.category}
                            </Badge>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold">${addon.price.toFixed(2)}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Desktop total */}
              <div className="hidden md:block">
                <Separator />
                <div className="flex justify-between items-center pt-4">
                  <span className="text-lg font-semibold">Total Amount:</span>
                  <span className="text-2xl font-bold text-blue-600">${calculateTotal().toFixed(2)}</span>
                </div>
              </div>
            </div>
          )}

          {/* Step 4: Consent & Notes */}
          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="flex items-center space-x-2 mb-4">
                <CreditCard className="w-5 h-5" />
                <h3 className="text-lg font-semibold">Consent & Final Notes</h3>
              </div>

              <div className="space-y-4">
                <div>
                  <Label htmlFor="notes">Additional Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => updateFormData("notes", e.target.value)}
                    placeholder="Any additional notes or special requests..."
                    rows={4}
                  />
                </div>

                <div className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex items-start space-x-3">
                    <Checkbox
                      id="consent"
                      checked={formData.consentGiven}
                      onCheckedChange={(checked) => updateFormData("consentGiven", checked)}
                    />
                    <div className="text-sm">
                      <Label htmlFor="consent" className="font-medium cursor-pointer">
                        I consent to the treatment(s) selected above *
                      </Label>
                      <p className="text-gray-600 mt-1">
                        I understand the nature of the treatment(s) and any associated risks. I consent to the
                        treatment(s) being performed and understand that no guarantee has been made regarding the
                        outcome.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Summary */}
                <div className="border rounded-lg p-4">
                  <h4 className="font-medium mb-3">Visit Summary</h4>
                  <div className="space-y-2 text-sm">
                    <div>
                      <span className="font-medium">Client:</span> {formData.firstName} {formData.lastName}
                    </div>
                    <div>
                      <span className="font-medium">Treatments:</span>{" "}
                      {formData.selectedTreatments.length > 0
                        ? treatments
                            .filter((t) => formData.selectedTreatments.includes(t.id))
                            .map((t) => t.name)
                            .join(", ")
                        : "None selected"}
                    </div>
                    {formData.selectedAddons.length > 0 && (
                      <div>
                        <span className="font-medium">Add-ons:</span>{" "}
                        {addons
                          .filter((a) => formData.selectedAddons.includes(a.id))
                          .map((a) => a.name)
                          .join(", ")}
                      </div>
                    )}
                    <Separator className="my-2" />
                    <div className="flex justify-between font-semibold">
                      <span>Total Amount:</span>
                      <span>${calculateTotal().toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between pt-6 border-t">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 1}
              className="flex items-center space-x-2 bg-transparent"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Previous</span>
            </Button>

            {currentStep < totalSteps ? (
              <Button onClick={nextStep} disabled={!canProceedToNextStep()} className="flex items-center space-x-2">
                <span>Next</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
            ) : (
              <Button
                onClick={handleSubmit}
                disabled={!canProceedToNextStep() || loading}
                className="flex items-center space-x-2"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Submitting...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>Complete Form</span>
                  </>
                )}
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
