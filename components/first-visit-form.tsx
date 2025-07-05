"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Alert, AlertDescription } from "@/components/ui/alert"
import {
  CheckCircle,
  AlertTriangle,
  User,
  Stethoscope,
  Package,
  FileText,
  FilePenLineIcon as Signature,
} from "lucide-react"
import {
  getAllTreatments,
  getTreatmentAddonsForLeads,
  findClientByContact,
  createFirstVisitForm,
  getClientHistory,
} from "@/lib/treatments"

interface Treatment {
  id: string
  name: string
  description?: string
  base_price?: number
  consent_text?: string
  treatment_categories: {
    name: string
  }
}

interface TreatmentAddon {
  id: string
  name: string
  description?: string
  price: number
  consent_text?: string
}

interface Client {
  id: string
  email: string
  phone?: string
  first_name: string
  last_name: string
  status: "lead" | "member"
  total_visits: number
}

interface FirstVisitFormProps {
  locationId: string
  staffMemberId: string
  onComplete?: (formData: any) => void
}

export function FirstVisitForm({ locationId, staffMemberId, onComplete }: FirstVisitFormProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [availableAddons, setAvailableAddons] = useState<TreatmentAddon[]>([])
  const [selectedAddons, setSelectedAddons] = useState<string[]>([])
  const [client, setClient] = useState<Client | null>(null)
  const [clientHistory, setClientHistory] = useState<any>(null)
  const [isExistingClient, setIsExistingClient] = useState(false)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  // Form data
  const [formData, setFormData] = useState({
    // Client Information
    email: "",
    phone: "",
    firstName: "",
    lastName: "",
    dateOfBirth: "",

    // Medical Information
    isPregnant: false,
    isNursing: false,
    hasAllergies: false,
    allergiesDescription: "",
    currentMedications: "",
    skinConditions: "",
    recentProcedures: "",
    medicalNotes: "",

    // Treatment Information
    treatmentGoals: "",
    previousTreatments: "",
    skinConcerns: "",

    // Consent
    consentSigned: false,
    consentSignature: "",
  })

  // Load treatments on component mount
  useEffect(() => {
    loadTreatments()
  }, [])

  const loadTreatments = async () => {
    setLoading(true)
    try {
      const result = await getAllTreatments()
      if (result.success) {
        setTreatments(result.treatments || [])
      } else {
        setError(result.error || "Failed to load treatments")
      }
    } catch (err) {
      setError("Failed to load treatments")
    } finally {
      setLoading(false)
    }
  }

  const handleTreatmentSelect = async (treatmentId: string) => {
    const treatment = treatments.find((t) => t.id === treatmentId)
    if (!treatment) return

    setSelectedTreatment(treatment)

    // Load add-ons for this treatment (only for leads)
    if (!client || client.status === "lead") {
      try {
        const result = await getTreatmentAddonsForLeads(treatmentId)
        if (result.success) {
          setAvailableAddons(result.addons || [])
        }
      } catch (err) {
        console.error("Failed to load add-ons:", err)
      }
    }
  }

  const handleClientInfoChange = async (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))

    // Check for existing client when email or phone is entered
    if ((field === "email" || field === "phone") && value.length > 3) {
      try {
        const result = await findClientByContact(
          field === "email" ? value : formData.email,
          field === "phone" ? value : formData.phone,
        )

        if (result.success && result.client) {
          setClient(result.client)
          setIsExistingClient(true)

          // Pre-fill form with existing client data
          setFormData((prev) => ({
            ...prev,
            email: result.client.email,
            phone: result.client.phone || "",
            firstName: result.client.first_name,
            lastName: result.client.last_name,
          }))

          // Load client history
          const historyResult = await getClientHistory(result.client.id)
          if (historyResult.success) {
            setClientHistory(historyResult)
          }
        } else {
          setClient(null)
          setIsExistingClient(false)
          setClientHistory(null)
        }
      } catch (err) {
        console.error("Error checking for existing client:", err)
      }
    }
  }

  const handleAddonToggle = (addonId: string) => {
    setSelectedAddons((prev) => (prev.includes(addonId) ? prev.filter((id) => id !== addonId) : [...prev, addonId]))
  }

  const calculateTotal = () => {
    const basePrice = selectedTreatment?.base_price || 0
    const addonsPrice = availableAddons
      .filter((addon) => selectedAddons.includes(addon.id))
      .reduce((sum, addon) => sum + addon.price, 0)
    return basePrice + addonsPrice
  }

  const handleSubmit = async () => {
    if (!selectedTreatment) {
      setError("Please select a treatment")
      return
    }

    if (!formData.consentSigned) {
      setError("Please provide consent and signature")
      return
    }

    setLoading(true)
    try {
      // Create or get client
      let clientId = client?.id

      if (!clientId) {
        // Create new client
        const { createClient } = await import("@/lib/treatments")
        const clientResult = await createClient({
          email: formData.email,
          phone: formData.phone,
          first_name: formData.firstName,
          last_name: formData.lastName,
          date_of_birth: formData.dateOfBirth || null,
          status: "lead",
        })

        if (!clientResult.success) {
          throw new Error(clientResult.error || "Failed to create client")
        }
        clientId = clientResult.client.id
      }

      // Prepare selected add-ons data
      const selectedAddonsData = availableAddons
        .filter((addon) => selectedAddons.includes(addon.id))
        .map((addon) => ({
          id: addon.id,
          name: addon.name,
          price: addon.price,
          consent_text: addon.consent_text,
        }))

      // Create first visit form
      const formResult = await createFirstVisitForm({
        client_id: clientId,
        location_id: locationId,
        treatment_id: selectedTreatment.id,
        staff_member_id: staffMemberId,

        // Medical Information
        is_pregnant: formData.isPregnant,
        is_nursing: formData.isNursing,
        has_allergies: formData.hasAllergies,
        allergies_description: formData.allergiesDescription,
        current_medications: formData.currentMedications,
        skin_conditions: formData.skinConditions,
        recent_procedures: formData.recentProcedures,
        medical_notes: formData.medicalNotes,

        // Treatment Information
        treatment_goals: formData.treatmentGoals,
        previous_treatments: formData.previousTreatments,
        skin_concerns: formData.skinConcerns,

        // Add-ons and pricing
        selected_addons: selectedAddonsData,
        total_amount: calculateTotal(),

        // Consent
        consent_signed: formData.consentSigned,
        consent_signature: formData.consentSignature,
        form_completed_by: staffMemberId,
        client_status_at_time: client?.status || "lead",
      })

      if (formResult.success) {
        onComplete?.(formResult.form)
      } else {
        throw new Error(formResult.error || "Failed to save form")
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit form")
    } finally {
      setLoading(false)
    }
  }

  const nextStep = () => {
    if (currentStep === 1 && !selectedTreatment) {
      setError("Please select a treatment first")
      return
    }
    if (currentStep === 2 && (!formData.firstName || !formData.lastName || !formData.email)) {
      setError("Please fill in required client information")
      return
    }
    setError(null)
    setCurrentStep((prev) => Math.min(prev + 1, 5))
  }

  const prevStep = () => {
    setCurrentStep((prev) => Math.max(prev - 1, 1))
  }

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center space-x-2 sm:space-x-4 mb-6 sm:mb-8">
      {[
        { step: 1, icon: Package, label: "Treatment" },
        { step: 2, icon: User, label: "Client Info" },
        { step: 3, icon: Stethoscope, label: "Medical" },
        { step: 4, icon: FileText, label: "Preferences" },
        { step: 5, icon: Signature, label: "Consent" },
      ].map(({ step, icon: Icon, label }) => (
        <div key={step} className="flex flex-col items-center">
          <div
            className={`w-8 h-8 sm:w-10 sm:h-10 rounded-full flex items-center justify-center ${
              currentStep >= step ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-600"
            }`}
          >
            {currentStep > step ? (
              <CheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />
            ) : (
              <Icon className="w-4 h-4 sm:w-5 sm:h-5" />
            )}
          </div>
          <span className="text-xs mt-1 text-gray-600 hidden sm:block">{label}</span>
        </div>
      ))}
    </div>
  )

  const renderTreatmentSelection = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
          <Package className="w-5 h-5" />
          Select Treatment
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid gap-4">
          {treatments.map((treatment) => (
            <div
              key={treatment.id}
              className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                selectedTreatment?.id === treatment.id
                  ? "border-blue-500 bg-blue-50"
                  : "border-gray-200 hover:border-gray-300"
              }`}
              onClick={() => handleTreatmentSelect(treatment.id)}
            >
              <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                <div className="flex-1">
                  <h3 className="font-semibold text-base sm:text-lg">{treatment.name}</h3>
                  <p className="text-sm text-gray-600 mt-1">{treatment.description}</p>
                  <Badge variant="outline" className="mt-2">
                    {treatment.treatment_categories.name}
                  </Badge>
                </div>
                {treatment.base_price && (
                  <div className="text-right">
                    <span className="text-lg sm:text-xl font-semibold">${treatment.base_price}</span>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )

  const renderClientInfo = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
          <User className="w-5 h-5" />
          Client Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {isExistingClient && client && (
          <Alert>
            <CheckCircle className="h-4 w-4" />
            <AlertDescription>
              Existing {client.status} found: {client.first_name} {client.last_name} ({client.total_visits} previous
              visits)
            </AlertDescription>
          </Alert>
        )}

        {clientHistory && clientHistory.visits.length > 0 && (
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Previous Visits</h4>
            <div className="space-y-2">
              {clientHistory.visits.slice(0, 3).map((visit: any, index: number) => (
                <div key={index} className="text-sm">
                  <span className="font-medium">{visit.treatments?.name || "Consultation"}</span>
                  <span className="text-gray-600 ml-2">{new Date(visit.visit_date).toLocaleDateString()}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="firstName" className="text-base">
              First Name *
            </Label>
            <Input
              id="firstName"
              value={formData.firstName}
              onChange={(e) => handleClientInfoChange("firstName", e.target.value)}
              required
              className="mt-1 h-12"
            />
          </div>
          <div>
            <Label htmlFor="lastName" className="text-base">
              Last Name *
            </Label>
            <Input
              id="lastName"
              value={formData.lastName}
              onChange={(e) => handleClientInfoChange("lastName", e.target.value)}
              required
              className="mt-1 h-12"
            />
          </div>
        </div>

        <div>
          <Label htmlFor="email" className="text-base">
            Email *
          </Label>
          <Input
            id="email"
            type="email"
            value={formData.email}
            onChange={(e) => handleClientInfoChange("email", e.target.value)}
            required
            className="mt-1 h-12"
          />
        </div>

        <div>
          <Label htmlFor="phone" className="text-base">
            Phone
          </Label>
          <Input
            id="phone"
            type="tel"
            value={formData.phone}
            onChange={(e) => handleClientInfoChange("phone", e.target.value)}
            className="mt-1 h-12"
          />
        </div>

        <div>
          <Label htmlFor="dateOfBirth" className="text-base">
            Date of Birth
          </Label>
          <Input
            id="dateOfBirth"
            type="date"
            value={formData.dateOfBirth}
            onChange={(e) => setFormData((prev) => ({ ...prev, dateOfBirth: e.target.value }))}
            className="mt-1 h-12"
          />
        </div>
      </CardContent>
    </Card>
  )

  const renderMedicalInfo = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
          <Stethoscope className="w-5 h-5" />
          Medical Information
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-center space-x-3">
            <Checkbox
              id="pregnant"
              checked={formData.isPregnant}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isPregnant: !!checked }))}
              className="w-5 h-5"
            />
            <Label htmlFor="pregnant" className="text-base">
              Are you currently pregnant?
            </Label>
          </div>

          <div className="flex items-center space-x-3">
            <Checkbox
              id="nursing"
              checked={formData.isNursing}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, isNursing: !!checked }))}
              className="w-5 h-5"
            />
            <Label htmlFor="nursing" className="text-base">
              Are you currently nursing?
            </Label>
          </div>

          <div className="flex items-center space-x-3">
            <Checkbox
              id="allergies"
              checked={formData.hasAllergies}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, hasAllergies: !!checked }))}
              className="w-5 h-5"
            />
            <Label htmlFor="allergies" className="text-base">
              Do you have any known allergies?
            </Label>
          </div>

          {formData.hasAllergies && (
            <div>
              <Label htmlFor="allergiesDescription" className="text-base">
                Please describe your allergies
              </Label>
              <Textarea
                id="allergiesDescription"
                value={formData.allergiesDescription}
                onChange={(e) => setFormData((prev) => ({ ...prev, allergiesDescription: e.target.value }))}
                placeholder="List any allergies to medications, skincare products, or other substances..."
                className="mt-1 min-h-[100px]"
              />
            </div>
          )}
        </div>

        <Separator />

        <div className="space-y-4">
          <div>
            <Label htmlFor="medications" className="text-base">
              Current Medications
            </Label>
            <Textarea
              id="medications"
              value={formData.currentMedications}
              onChange={(e) => setFormData((prev) => ({ ...prev, currentMedications: e.target.value }))}
              placeholder="List any medications you are currently taking..."
              className="mt-1 min-h-[100px]"
            />
          </div>

          <div>
            <Label htmlFor="skinConditions" className="text-base">
              Skin Conditions
            </Label>
            <Textarea
              id="skinConditions"
              value={formData.skinConditions}
              onChange={(e) => setFormData((prev) => ({ ...prev, skinConditions: e.target.value }))}
              placeholder="Any current skin conditions, sensitivities, or concerns..."
              className="mt-1 min-h-[100px]"
            />
          </div>

          <div>
            <Label htmlFor="recentProcedures" className="text-base">
              Recent Cosmetic Procedures
            </Label>
            <Textarea
              id="recentProcedures"
              value={formData.recentProcedures}
              onChange={(e) => setFormData((prev) => ({ ...prev, recentProcedures: e.target.value }))}
              placeholder="Any cosmetic procedures in the last 6 months..."
              className="mt-1 min-h-[100px]"
            />
          </div>

          <div>
            <Label htmlFor="medicalNotes" className="text-base">
              Additional Medical Notes
            </Label>
            <Textarea
              id="medicalNotes"
              value={formData.medicalNotes}
              onChange={(e) => setFormData((prev) => ({ ...prev, medicalNotes: e.target.value }))}
              placeholder="Any other medical information we should know..."
              className="mt-1 min-h-[100px]"
            />
          </div>
        </div>
      </CardContent>
    </Card>
  )

  const renderTreatmentPreferences = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
          <FileText className="w-5 h-5" />
          Treatment Preferences & Add-ons
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div>
            <Label htmlFor="treatmentGoals" className="text-base">
              Treatment Goals
            </Label>
            <Textarea
              id="treatmentGoals"
              value={formData.treatmentGoals}
              onChange={(e) => setFormData((prev) => ({ ...prev, treatmentGoals: e.target.value }))}
              placeholder="What are you hoping to achieve with this treatment?"
              className="mt-1 min-h-[100px]"
            />
          </div>

          <div>
            <Label htmlFor="skinConcerns" className="text-base">
              Primary Skin Concerns
            </Label>
            <Textarea
              id="skinConcerns"
              value={formData.skinConcerns}
              onChange={(e) => setFormData((prev) => ({ ...prev, skinConcerns: e.target.value }))}
              placeholder="What skin concerns would you like to address?"
              className="mt-1 min-h-[100px]"
            />
          </div>

          <div>
            <Label htmlFor="previousTreatments" className="text-base">
              Previous Treatments
            </Label>
            <Textarea
              id="previousTreatments"
              value={formData.previousTreatments}
              onChange={(e) => setFormData((prev) => ({ ...prev, previousTreatments: e.target.value }))}
              placeholder="Have you had similar treatments before? How did they work for you?"
              className="mt-1 min-h-[100px]"
            />
          </div>
        </div>

        {/* Add-ons section (only for leads) */}
        {(!client || client.status === "lead") && availableAddons.length > 0 && (
          <>
            <Separator />
            <div>
              <h3 className="text-lg font-semibold mb-4">Available Add-ons</h3>
              <div className="space-y-3">
                {availableAddons.map((addon) => (
                  <div
                    key={addon.id}
                    className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                      selectedAddons.includes(addon.id)
                        ? "border-blue-500 bg-blue-50"
                        : "border-gray-200 hover:border-gray-300"
                    }`}
                    onClick={() => handleAddonToggle(addon.id)}
                  >
                    <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-3">
                          <Checkbox
                            checked={selectedAddons.includes(addon.id)}
                            onChange={() => handleAddonToggle(addon.id)}
                            className="w-5 h-5"
                          />
                          <h4 className="font-semibold text-base">{addon.name}</h4>
                        </div>
                        {addon.description && <p className="text-sm text-gray-600 mt-1 ml-8">{addon.description}</p>}
                      </div>
                      <div className="text-right ml-4">
                        <span className="text-lg font-semibold">+${addon.price}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {selectedAddons.length > 0 && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <div className="flex justify-between items-center">
                    <span className="font-semibold text-base">Total Amount:</span>
                    <span className="text-xl font-bold">${calculateTotal()}</span>
                  </div>
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  )

  const renderConsent = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-lg sm:text-xl">
          <Signature className="w-5 h-5" />
          Consent & Agreement
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {selectedTreatment && (
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold mb-2">Treatment Consent: {selectedTreatment.name}</h4>
            <p className="text-sm text-gray-700">{selectedTreatment.consent_text}</p>
          </div>
        )}

        {selectedAddons.length > 0 && (
          <div className="space-y-3">
            <h4 className="font-semibold">Add-on Consents:</h4>
            {availableAddons
              .filter((addon) => selectedAddons.includes(addon.id))
              .map((addon) => (
                <div key={addon.id} className="bg-gray-50 p-3 rounded-lg">
                  <h5 className="font-medium">{addon.name}</h5>
                  {addon.consent_text && <p className="text-sm text-gray-700 mt-1">{addon.consent_text}</p>}
                </div>
              ))}
          </div>
        )}

        <div className="border-t pt-4">
          <div className="flex items-start space-x-3">
            <Checkbox
              id="consent"
              checked={formData.consentSigned}
              onCheckedChange={(checked) => setFormData((prev) => ({ ...prev, consentSigned: !!checked }))}
              className="w-5 h-5 mt-1"
            />
            <Label htmlFor="consent" className="text-sm leading-relaxed">
              I have read and understand the treatment information and consent forms above. I consent to receive the
              selected treatment and any chosen add-ons. I understand the potential risks and benefits, and I agree to
              follow all pre and post-treatment instructions.
            </Label>
          </div>
        </div>

        <div>
          <Label htmlFor="signature" className="text-base">
            Digital Signature
          </Label>
          <Input
            id="signature"
            value={formData.consentSignature}
            onChange={(e) => setFormData((prev) => ({ ...prev, consentSignature: e.target.value }))}
            placeholder="Type your full name as your digital signature"
            required
            className="mt-1 h-12"
          />
        </div>

        {calculateTotal() > 0 && (
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex justify-between items-center">
              <span className="text-lg font-semibold">Total Amount:</span>
              <span className="text-2xl font-bold text-blue-600">${calculateTotal()}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )

  if (loading && treatments.length === 0) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-2 text-gray-600">Loading treatments...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="max-w-4xl mx-auto p-4 sm:p-6">
      <div className="mb-6 sm:mb-8">
        <h1 className="text-2xl sm:text-3xl font-bold text-center mb-2">First Visit Form</h1>
        <p className="text-gray-600 text-center text-sm sm:text-base">
          {currentStep <= 1 ? "Staff completes this section" : "Client completes on iPad"}
        </p>
      </div>

      {renderStepIndicator()}

      {error && (
        <Alert className="mb-6">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="mb-6 sm:mb-8">
        {currentStep === 1 && renderTreatmentSelection()}
        {currentStep === 2 && renderClientInfo()}
        {currentStep === 3 && renderMedicalInfo()}
        {currentStep === 4 && renderTreatmentPreferences()}
        {currentStep === 5 && renderConsent()}
      </div>

      <div className="flex flex-col sm:flex-row justify-between gap-4">
        <Button variant="outline" onClick={prevStep} disabled={currentStep === 1} className="h-12 px-6 bg-transparent">
          Previous
        </Button>

        {currentStep < 5 ? (
          <Button onClick={nextStep} className="h-12 px-6">
            Next
          </Button>
        ) : (
          <Button
            onClick={handleSubmit}
            disabled={loading || !formData.consentSigned || !formData.consentSignature}
            className="h-12 px-6"
          >
            {loading ? "Submitting..." : "Complete Form"}
          </Button>
        )}
      </div>
    </div>
  )
}

// Default export for backward compatibility
export default FirstVisitForm
