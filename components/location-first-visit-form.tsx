"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { AlertCircle, DollarSign, Clock, User, FileText, Heart } from "lucide-react"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { getAvailableLocationTreatments, getAvailableLocationAddons } from "@/lib/locations"
import { createLocationFirstVisitForm, trackFormAnalytics } from "@/lib/treatments"

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
}

interface Treatment {
  id: string
  name: string
  description: string
  final_price: number
  duration: number
  category: string
}

interface Addon {
  id: string
  name: string
  description: string
  final_price: number
  category: string
}

interface LocationFirstVisitFormProps {
  location: Location
  locationSlug: string
}

export default function LocationFirstVisitForm({ location, locationSlug }: LocationFirstVisitFormProps) {
  const router = useRouter()
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [addons, setAddons] = useState<Addon[]>([])
  const [startTime] = useState(new Date())

  // Form data
  const [selectedTreatments, setSelectedTreatments] = useState<string[]>([])
  const [selectedAddons, setSelectedAddons] = useState<string[]>([])
  const [clientInfo, setClientInfo] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    dateOfBirth: "",
    emergencyContact: "",
    emergencyPhone: "",
  })
  const [medicalHistory, setMedicalHistory] = useState({
    allergies: "",
    medications: "",
    skinConditions: "",
    previousTreatments: "",
    pregnantOrNursing: "",
    otherConditions: "",
  })
  const [consent, setConsent] = useState({
    treatmentConsent: false,
    photoConsent: false,
    privacyConsent: false,
    marketingConsent: false,
  })

  const [errors, setErrors] = useState<Record<string, string>>({})

  useEffect(() => {
    loadTreatmentsAndAddons()
  }, [locationSlug])

  const loadTreatmentsAndAddons = async () => {
    try {
      const [treatmentsResult, addonsResult] = await Promise.all([
        getAvailableLocationTreatments(locationSlug),
        getAvailableLocationAddons(locationSlug),
      ])

      if (treatmentsResult.success) {
        setTreatments(treatmentsResult.treatments || [])
      }

      if (addonsResult.success) {
        setAddons(addonsResult.addons || [])
      }
    } catch (error) {
      console.error("Error loading treatments and addons:", error)
    }
  }

  const handleTreatmentChange = async (treatmentId: string, checked: boolean) => {
    const treatment = treatments.find((t) => t.id === treatmentId)
    if (!treatment) return

    if (checked) {
      setSelectedTreatments((prev) => [...prev, treatmentId])
      await trackFormAnalytics({
        locationId: location.id,
        locationSlug,
        treatmentId,
        actionType: "selected",
        basePrice: treatment.final_price - (treatment.price_adjustment || 0),
        adjustedPrice: treatment.final_price,
      })
    } else {
      setSelectedTreatments((prev) => prev.filter((id) => id !== treatmentId))
      await trackFormAnalytics({
        locationId: location.id,
        locationSlug,
        treatmentId,
        actionType: "deselected",
        basePrice: treatment.final_price - (treatment.price_adjustment || 0),
        adjustedPrice: treatment.final_price,
      })
    }
  }

  const handleAddonChange = async (addonId: string, checked: boolean) => {
    const addon = addons.find((a) => a.id === addonId)
    if (!addon) return

    if (checked) {
      setSelectedAddons((prev) => [...prev, addonId])
      await trackFormAnalytics({
        locationId: location.id,
        locationSlug,
        addonId,
        actionType: "selected",
        basePrice: addon.final_price - (addon.price_adjustment || 0),
        adjustedPrice: addon.final_price,
      })
    } else {
      setSelectedAddons((prev) => prev.filter((id) => id !== addonId))
      await trackFormAnalytics({
        locationId: location.id,
        locationSlug,
        addonId,
        actionType: "deselected",
        basePrice: addon.final_price - (addon.price_adjustment || 0),
        adjustedPrice: addon.final_price,
      })
    }
  }

  const validateStep = (step: number): boolean => {
    const newErrors: Record<string, string> = {}

    if (step === 2) {
      if (!clientInfo.firstName.trim()) newErrors.firstName = "First name is required"
      if (!clientInfo.lastName.trim()) newErrors.lastName = "Last name is required"
      if (!clientInfo.email.trim()) newErrors.email = "Email is required"
      if (!clientInfo.phone.trim()) newErrors.phone = "Phone is required"
      if (!clientInfo.dateOfBirth) newErrors.dateOfBirth = "Date of birth is required"
      if (!clientInfo.emergencyContact.trim()) newErrors.emergencyContact = "Emergency contact is required"
      if (!clientInfo.emergencyPhone.trim()) newErrors.emergencyPhone = "Emergency phone is required"
    }

    if (step === 4) {
      if (!consent.treatmentConsent) newErrors.treatmentConsent = "Treatment consent is required"
      if (!consent.privacyConsent) newErrors.privacyConsent = "Privacy consent is required"
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleNext = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => prev + 1)
    }
  }

  const handlePrevious = () => {
    setCurrentStep((prev) => prev - 1)
  }

  const calculateTotal = () => {
    const treatmentTotal = selectedTreatments.reduce((sum, id) => {
      const treatment = treatments.find((t) => t.id === id)
      return sum + (treatment?.final_price || 0)
    }, 0)

    const addonTotal = selectedAddons.reduce((sum, id) => {
      const addon = addons.find((a) => a.id === id)
      return sum + (addon?.final_price || 0)
    }, 0)

    return treatmentTotal + addonTotal
  }

  const handleSubmit = async () => {
    if (!validateStep(4)) return

    setLoading(true)
    try {
      const timeToComplete = Math.floor((new Date().getTime() - startTime.getTime()) / 1000)
      const totalAmount = calculateTotal()

      const formData = {
        locationId: location.id,
        locationSlug,
        selectedTreatments,
        selectedAddons,
        clientInfo,
        medicalHistory,
        consent,
        totalAmount,
        timeToComplete,
        startedAt: startTime.toISOString(),
      }

      const result = await createLocationFirstVisitForm(formData)

      if (result.success) {
        router.push(`/first-visit/${locationSlug}/thank-you?formId=${result.formId}`)
      } else {
        setErrors({ submit: result.error || "Failed to submit form" })
      }
    } catch (error) {
      setErrors({ submit: "An unexpected error occurred" })
    } finally {
      setLoading(false)
    }
  }

  const groupedTreatments = treatments.reduce(
    (acc, treatment) => {
      if (!acc[treatment.category]) {
        acc[treatment.category] = []
      }
      acc[treatment.category].push(treatment)
      return acc
    },
    {} as Record<string, Treatment[]>,
  )

  const groupedAddons = addons.reduce(
    (acc, addon) => {
      if (!acc[addon.category]) {
        acc[addon.category] = []
      }
      acc[addon.category].push(addon)
      return acc
    },
    {} as Record<string, Addon[]>,
  )

  const renderStepIndicator = () => (
    <div className="flex items-center justify-center mb-8">
      {[1, 2, 3, 4].map((step) => (
        <div key={step} className="flex items-center">
          <div
            className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-medium ${
              step <= currentStep ? "bg-blue-600 text-white" : "bg-gray-200 text-gray-600"
            }`}
          >
            {step}
          </div>
          {step < 4 && <div className={`w-12 h-1 mx-2 ${step < currentStep ? "bg-blue-600" : "bg-gray-200"}`} />}
        </div>
      ))}
    </div>
  )

  const renderTreatmentSelection = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <Heart className="h-5 w-5" />
          <span>Select Your Treatments</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {Object.entries(groupedTreatments).map(([category, categoryTreatments]) => (
          <div key={category}>
            <h3 className="font-semibold text-lg mb-3 text-gray-900">{category}</h3>
            <div className="space-y-3">
              {categoryTreatments.map((treatment) => (
                <div key={treatment.id} className="border rounded-lg p-4">
                  <div className="flex items-start space-x-3">
                    <Checkbox
                      id={treatment.id}
                      checked={selectedTreatments.includes(treatment.id)}
                      onCheckedChange={(checked) => handleTreatmentChange(treatment.id, checked as boolean)}
                    />
                    <div className="flex-1">
                      <div className="flex items-center justify-between">
                        <Label htmlFor={treatment.id} className="font-medium cursor-pointer">
                          {treatment.name}
                        </Label>
                        <div className="flex items-center space-x-2">
                          <Badge variant="secondary" className="flex items-center space-x-1">
                            <Clock className="h-3 w-3" />
                            <span>{treatment.duration}min</span>
                          </Badge>
                          <Badge className="flex items-center space-x-1">
                            <DollarSign className="h-3 w-3" />
                            <span>{treatment.final_price}</span>
                          </Badge>
                        </div>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">{treatment.description}</p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}

        {Object.keys(groupedAddons).length > 0 && (
          <>
            <Separator />
            <div>
              <h3 className="font-semibold text-lg mb-3 text-gray-900">Add-On Services</h3>
              {Object.entries(groupedAddons).map(([category, categoryAddons]) => (
                <div key={category} className="mb-4">
                  <h4 className="font-medium text-gray-700 mb-2">{category}</h4>
                  <div className="space-y-2">
                    {categoryAddons.map((addon) => (
                      <div key={addon.id} className="border rounded-lg p-3">
                        <div className="flex items-start space-x-3">
                          <Checkbox
                            id={addon.id}
                            checked={selectedAddons.includes(addon.id)}
                            onCheckedChange={(checked) => handleAddonChange(addon.id, checked as boolean)}
                          />
                          <div className="flex-1">
                            <div className="flex items-center justify-between">
                              <Label htmlFor={addon.id} className="font-medium cursor-pointer">
                                {addon.name}
                              </Label>
                              <Badge className="flex items-center space-x-1">
                                <DollarSign className="h-3 w-3" />
                                <span>{addon.final_price}</span>
                              </Badge>
                            </div>
                            <p className="text-sm text-gray-600 mt-1">{addon.description}</p>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}

        {(selectedTreatments.length > 0 || selectedAddons.length > 0) && (
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center justify-between">
              <span className="font-medium text-blue-900">Estimated Total:</span>
              <span className="text-xl font-bold text-blue-900">${calculateTotal().toFixed(2)}</span>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )

  const renderClientInfo = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <User className="h-5 w-5" />
          <span>Your Information</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="firstName">First Name *</Label>
            <Input
              id="firstName"
              value={clientInfo.firstName}
              onChange={(e) => setClientInfo((prev) => ({ ...prev, firstName: e.target.value }))}
              className={errors.firstName ? "border-red-500" : ""}
            />
            {errors.firstName && <p className="text-red-500 text-sm mt-1">{errors.firstName}</p>}
          </div>
          <div>
            <Label htmlFor="lastName">Last Name *</Label>
            <Input
              id="lastName"
              value={clientInfo.lastName}
              onChange={(e) => setClientInfo((prev) => ({ ...prev, lastName: e.target.value }))}
              className={errors.lastName ? "border-red-500" : ""}
            />
            {errors.lastName && <p className="text-red-500 text-sm mt-1">{errors.lastName}</p>}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="email">Email Address *</Label>
            <Input
              id="email"
              type="email"
              value={clientInfo.email}
              onChange={(e) => setClientInfo((prev) => ({ ...prev, email: e.target.value }))}
              className={errors.email ? "border-red-500" : ""}
            />
            {errors.email && <p className="text-red-500 text-sm mt-1">{errors.email}</p>}
          </div>
          <div>
            <Label htmlFor="phone">Phone Number *</Label>
            <Input
              id="phone"
              type="tel"
              value={clientInfo.phone}
              onChange={(e) => setClientInfo((prev) => ({ ...prev, phone: e.target.value }))}
              className={errors.phone ? "border-red-500" : ""}
            />
            {errors.phone && <p className="text-red-500 text-sm mt-1">{errors.phone}</p>}
          </div>
        </div>

        <div>
          <Label htmlFor="dateOfBirth">Date of Birth *</Label>
          <Input
            id="dateOfBirth"
            type="date"
            value={clientInfo.dateOfBirth}
            onChange={(e) => setClientInfo((prev) => ({ ...prev, dateOfBirth: e.target.value }))}
            className={errors.dateOfBirth ? "border-red-500" : ""}
          />
          {errors.dateOfBirth && <p className="text-red-500 text-sm mt-1">{errors.dateOfBirth}</p>}
        </div>

        <Separator />

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="emergencyContact">Emergency Contact Name *</Label>
            <Input
              id="emergencyContact"
              value={clientInfo.emergencyContact}
              onChange={(e) => setClientInfo((prev) => ({ ...prev, emergencyContact: e.target.value }))}
              className={errors.emergencyContact ? "border-red-500" : ""}
            />
            {errors.emergencyContact && <p className="text-red-500 text-sm mt-1">{errors.emergencyContact}</p>}
          </div>
          <div>
            <Label htmlFor="emergencyPhone">Emergency Contact Phone *</Label>
            <Input
              id="emergencyPhone"
              type="tel"
              value={clientInfo.emergencyPhone}
              onChange={(e) => setClientInfo((prev) => ({ ...prev, emergencyPhone: e.target.value }))}
              className={errors.emergencyPhone ? "border-red-500" : ""}
            />
            {errors.emergencyPhone && <p className="text-red-500 text-sm mt-1">{errors.emergencyPhone}</p>}
          </div>
        </div>
      </CardContent>
    </Card>
  )

  const renderMedicalHistory = () => (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center space-x-2">
          <FileText className="h-5 w-5" />
          <span>Medical History</span>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div>
          <Label htmlFor="allergies">Known Allergies</Label>
          <Textarea
            id="allergies"
            placeholder="Please list any known allergies..."
            value={medicalHistory.allergies}
            onChange={(e) => setMedicalHistory((prev) => ({ ...prev, allergies: e.target.value }))}
          />
        </div>

        <div>
          <Label htmlFor="medications">Current Medications</Label>
          <Textarea
            id="medications"
            placeholder="Please list any current medications..."
            value={medicalHistory.medications}
            onChange={(e) => setMedicalHistory((prev) => ({ ...prev, medications: e.target.value }))}
          />
        </div>

        <div>
          <Label htmlFor="skinConditions">Skin Conditions</Label>
          <Textarea
            id="skinConditions"
            placeholder="Please describe any skin conditions or concerns..."
            value={medicalHistory.skinConditions}
            onChange={(e) => setMedicalHistory((prev) => ({ ...prev, skinConditions: e.target.value }))}
          />
        </div>

        <div>
          <Label htmlFor="previousTreatments">Previous Aesthetic Treatments</Label>
          <Textarea
            id="previousTreatments"
            placeholder="Please describe any previous aesthetic treatments..."
            value={medicalHistory.previousTreatments}
            onChange={(e) => setMedicalHistory((prev) => ({ ...prev, previousTreatments: e.target.value }))}
          />
        </div>

        <div>
          <Label>Are you currently pregnant or nursing?</Label>
          <RadioGroup
            value={medicalHistory.pregnantOrNursing}
            onValueChange={(value) => setMedicalHistory((prev) => ({ ...prev, pregnantOrNursing: value }))}
            className="mt-2"
          >
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="yes" id="pregnant-yes" />
              <Label htmlFor="pregnant-yes">Yes</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="no" id="pregnant-no" />
              <Label htmlFor="pregnant-no">No</Label>
            </div>
            <div className="flex items-center space-x-2">
              <RadioGroupItem value="prefer-not-to-say" id="pregnant-prefer" />
              <Label htmlFor="pregnant-prefer">Prefer not to say</Label>
            </div>
          </RadioGroup>
        </div>

        <div>
          <Label htmlFor="otherConditions">Other Medical Conditions</Label>
          <Textarea
            id="otherConditions"
            placeholder="Please describe any other relevant medical conditions..."
            value={medicalHistory.otherConditions}
            onChange={(e) => setMedicalHistory((prev) => ({ ...prev, otherConditions: e.target.value }))}
          />
        </div>
      </CardContent>
    </Card>
  )

  const renderConsent = () => (
    <Card>
      <CardHeader>
        <CardTitle>Consent and Agreements</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-4">
          <div className="flex items-start space-x-3">
            <Checkbox
              id="treatmentConsent"
              checked={consent.treatmentConsent}
              onCheckedChange={(checked) => setConsent((prev) => ({ ...prev, treatmentConsent: checked as boolean }))}
              className={errors.treatmentConsent ? "border-red-500" : ""}
            />
            <div>
              <Label htmlFor="treatmentConsent" className="cursor-pointer">
                Treatment Consent *
              </Label>
              <p className="text-sm text-gray-600 mt-1">
                I consent to receive the selected treatments and understand the associated risks and benefits.
              </p>
              {errors.treatmentConsent && <p className="text-red-500 text-sm mt-1">{errors.treatmentConsent}</p>}
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <Checkbox
              id="photoConsent"
              checked={consent.photoConsent}
              onCheckedChange={(checked) => setConsent((prev) => ({ ...prev, photoConsent: checked as boolean }))}
            />
            <div>
              <Label htmlFor="photoConsent" className="cursor-pointer">
                Photo Consent
              </Label>
              <p className="text-sm text-gray-600 mt-1">
                I consent to before/after photos being taken for treatment documentation and potential marketing use.
              </p>
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <Checkbox
              id="privacyConsent"
              checked={consent.privacyConsent}
              onCheckedChange={(checked) => setConsent((prev) => ({ ...prev, privacyConsent: checked as boolean }))}
              className={errors.privacyConsent ? "border-red-500" : ""}
            />
            <div>
              <Label htmlFor="privacyConsent" className="cursor-pointer">
                Privacy Policy Agreement *
              </Label>
              <p className="text-sm text-gray-600 mt-1">
                I have read and agree to the privacy policy and understand how my information will be used.
              </p>
              {errors.privacyConsent && <p className="text-red-500 text-sm mt-1">{errors.privacyConsent}</p>}
            </div>
          </div>

          <div className="flex items-start space-x-3">
            <Checkbox
              id="marketingConsent"
              checked={consent.marketingConsent}
              onCheckedChange={(checked) => setConsent((prev) => ({ ...prev, marketingConsent: checked as boolean }))}
            />
            <div>
              <Label htmlFor="marketingConsent" className="cursor-pointer">
                Marketing Communications
              </Label>
              <p className="text-sm text-gray-600 mt-1">
                I would like to receive promotional emails and updates about services and special offers.
              </p>
            </div>
          </div>
        </div>

        {(selectedTreatments.length > 0 || selectedAddons.length > 0) && (
          <div className="bg-blue-50 rounded-lg p-4">
            <h3 className="font-semibold text-blue-900 mb-2">Selected Services Summary</h3>
            <div className="space-y-2">
              {selectedTreatments.map((treatmentId) => {
                const treatment = treatments.find((t) => t.id === treatmentId)
                return treatment ? (
                  <div key={treatmentId} className="flex justify-between text-sm">
                    <span>{treatment.name}</span>
                    <span>${treatment.final_price.toFixed(2)}</span>
                  </div>
                ) : null
              })}
              {selectedAddons.map((addonId) => {
                const addon = addons.find((a) => a.id === addonId)
                return addon ? (
                  <div key={addonId} className="flex justify-between text-sm">
                    <span>{addon.name}</span>
                    <span>${addon.final_price.toFixed(2)}</span>
                  </div>
                ) : null
              })}
              <Separator />
              <div className="flex justify-between font-semibold text-blue-900">
                <span>Total:</span>
                <span>${calculateTotal().toFixed(2)}</span>
              </div>
            </div>
          </div>
        )}

        {errors.submit && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{errors.submit}</AlertDescription>
          </Alert>
        )}
      </CardContent>
    </Card>
  )

  return (
    <div className="space-y-6">
      {renderStepIndicator()}

      {currentStep === 1 && renderTreatmentSelection()}
      {currentStep === 2 && renderClientInfo()}
      {currentStep === 3 && renderMedicalHistory()}
      {currentStep === 4 && renderConsent()}

      <div className="flex justify-between">
        {currentStep > 1 && (
          <Button variant="outline" onClick={handlePrevious}>
            Previous
          </Button>
        )}
        <div className="flex-1" />
        {currentStep < 4 ? (
          <Button onClick={handleNext}>Next</Button>
        ) : (
          <Button onClick={handleSubmit} disabled={loading}>
            {loading ? "Submitting..." : "Submit Form"}
          </Button>
        )}
      </div>
    </div>
  )
}
