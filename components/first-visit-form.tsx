"use client"
import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Checkbox } from "@/components/ui/checkbox"
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group"
import { Separator } from "@/components/ui/separator"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Loader2, ChevronLeft, ChevronRight, Check, AlertCircle, User, FileText, Heart, Shield } from "lucide-react"
import {
  getTreatmentCategories,
  getTreatmentsByCategory,
  getTreatmentAddons,
  findClient,
  createClient,
  getClientHistory,
  createFirstVisitForm,
  updateFirstVisitForm,
  completeFirstVisitForm,
  type Treatment,
  type TreatmentCategory,
  type TreatmentAddon,
  type Client,
} from "@/lib/treatments"
import { getCurrentUser } from "@/lib/user"

interface FirstVisitFormProps {
  locationId: string
  onComplete?: (formData: any) => void
}

const steps = [
  { id: 1, name: "Treatment Selection", icon: FileText },
  { id: 2, name: "Client Information", icon: User },
  { id: 3, name: "Medical History", icon: Heart },
  { id: 4, name: "Preferences", icon: Shield },
  { id: 5, name: "Consent & Signature", icon: Check },
]

export function FirstVisitForm({ locationId, onComplete }: FirstVisitFormProps) {
  const [currentStep, setCurrentStep] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [formId, setFormId] = useState<string | null>(null)

  // Step 1: Treatment Selection
  const [categories, setCategories] = useState<TreatmentCategory[]>([])
  const [treatments, setTreatments] = useState<Treatment[]>([])
  const [selectedTreatment, setSelectedTreatment] = useState<Treatment | null>(null)
  const [addons, setAddons] = useState<TreatmentAddon[]>([])
  const [selectedAddons, setSelectedAddons] = useState<string[]>([])

  // Step 2: Client Information
  const [clientData, setClientData] = useState({
    email: "",
    phone: "",
    first_name: "",
    last_name: "",
    date_of_birth: "",
    address: "",
    city: "",
    state: "",
    zip_code: "",
    emergency_contact_name: "",
    emergency_contact_phone: "",
  })
  const [existingClient, setExistingClient] = useState<Client | null>(null)
  const [clientHistory, setClientHistory] = useState<any[]>([])
  const [isNewClient, setIsNewClient] = useState(true)

  // Step 3: Medical History
  const [medicalData, setMedicalData] = useState({
    medical_conditions: "",
    medications: "",
    allergies: "",
    previous_treatments: "",
  })

  // Step 4: Preferences
  const [preferencesData, setPreferencesData] = useState({
    skin_concerns: "",
    treatment_goals: "",
    communication_preference: "email",
    marketing_consent: false,
  })

  // Step 5: Consent
  const [consentData, setConsentData] = useState({
    consent_given: false,
    consent_signature: "",
    terms_accepted: false,
    privacy_accepted: false,
  })

  // Pricing
  const [totalAmount, setTotalAmount] = useState(0)

  useEffect(() => {
    loadTreatmentCategories()
  }, [])

  useEffect(() => {
    calculateTotal()
  }, [selectedTreatment, selectedAddons, addons])

  const loadTreatmentCategories = async () => {
    setLoading(true)
    try {
      const result = await getTreatmentCategories()
      if (result.success) {
        setCategories(result.data)
      } else {
        setError(result.error)
      }
    } catch (err) {
      setError("Failed to load treatment categories")
    } finally {
      setLoading(false)
    }
  }

  const loadTreatments = async (categoryId: string) => {
    setLoading(true)
    try {
      const result = await getTreatmentsByCategory(categoryId)
      if (result.success) {
        setTreatments(result.data)
      } else {
        setError(result.error)
      }
    } catch (err) {
      setError("Failed to load treatments")
    } finally {
      setLoading(false)
    }
  }

  const loadTreatmentAddons = async (treatmentId: string) => {
    setLoading(true)
    try {
      const result = await getTreatmentAddons(treatmentId)
      if (result.success) {
        setAddons(result.data)
      } else {
        setError(result.error)
      }
    } catch (err) {
      setError("Failed to load treatment add-ons")
    } finally {
      setLoading(false)
    }
  }

  const handleTreatmentSelect = async (treatment: Treatment) => {
    setSelectedTreatment(treatment)
    setSelectedAddons([])
    await loadTreatmentAddons(treatment.id)
  }

  const checkExistingClient = async () => {
    if (!clientData.email && !clientData.phone) return

    setLoading(true)
    try {
      const result = await findClient(clientData.email, clientData.phone)
      if (result.success && result.data) {
        setExistingClient(result.data)
        setIsNewClient(false)
        setClientData({
          ...clientData,
          ...result.data,
        })

        // Load client history
        const historyResult = await getClientHistory(result.data.id)
        if (historyResult.success) {
          setClientHistory(historyResult.data)
        }
      } else {
        setExistingClient(null)
        setIsNewClient(true)
        setClientHistory([])
      }
    } catch (err) {
      setError("Failed to check existing client")
    } finally {
      setLoading(false)
    }
  }

  const calculateTotal = () => {
    let total = selectedTreatment?.base_price || 0
    selectedAddons.forEach((addonId) => {
      const addon = addons.find((a) => a.id === addonId)
      if (addon) {
        total += addon.price
      }
    })
    setTotalAmount(total)
  }

  const handleNext = async () => {
    if (currentStep === 1 && !selectedTreatment) {
      setError("Please select a treatment")
      return
    }

    if (currentStep === 2) {
      if (!clientData.email || !clientData.first_name || !clientData.last_name) {
        setError("Please fill in required client information")
        return
      }
      await checkExistingClient()
    }

    if (currentStep === 5) {
      await handleSubmit()
      return
    }

    setCurrentStep(currentStep + 1)
    setError(null)
  }

  const handlePrevious = () => {
    setCurrentStep(currentStep - 1)
    setError(null)
  }

  const handleSubmit = async () => {
    if (!consentData.consent_given || !consentData.terms_accepted || !consentData.privacy_accepted) {
      setError("Please provide all required consents")
      return
    }

    setLoading(true)
    try {
      const user = await getCurrentUser()
      if (!user) {
        setError("Authentication required")
        return
      }

      let clientId = existingClient?.id

      // Create new client if needed
      if (!clientId) {
        const clientResult = await createClient(clientData)
        if (!clientResult.success) {
          setError(clientResult.error)
          return
        }
        clientId = clientResult.data.id
      }

      // Create or update form
      const formData = {
        client_id: clientId,
        treatment_id: selectedTreatment!.id,
        staff_user_id: user.id,
        location_id: locationId,
        selected_addons: selectedAddons,
        medical_conditions: medicalData.medical_conditions,
        medications: medicalData.medications,
        allergies: medicalData.allergies,
        previous_treatments: medicalData.previous_treatments,
        skin_concerns: preferencesData.skin_concerns,
        treatment_goals: preferencesData.treatment_goals,
        consent_given: consentData.consent_given,
        consent_signature: consentData.consent_signature,
        total_amount: totalAmount,
      }

      let result
      if (formId) {
        result = await updateFirstVisitForm(formId, formData)
      } else {
        result = await createFirstVisitForm(formData)
        if (result.success) {
          setFormId(result.data.id)
        }
      }

      if (!result.success) {
        setError(result.error)
        return
      }

      // Complete the form
      const completeResult = await completeFirstVisitForm(result.data.id)
      if (!completeResult.success) {
        setError(completeResult.error)
        return
      }

      onComplete?.(completeResult.data)
    } catch (err) {
      setError("Failed to submit form")
    } finally {
      setLoading(false)
    }
  }

  const renderStepContent = () => {
    switch (currentStep) {
      case 1:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Select Treatment Category</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {categories.map((category) => (
                  <Card
                    key={category.id}
                    className="cursor-pointer hover:shadow-md transition-shadow"
                    onClick={() => loadTreatments(category.id)}
                  >
                    <CardHeader className="pb-3">
                      <CardTitle className="text-base">{category.name}</CardTitle>
                      {category.description && (
                        <CardDescription className="text-sm">{category.description}</CardDescription>
                      )}
                    </CardHeader>
                  </Card>
                ))}
              </div>
            </div>

            {treatments.length > 0 && (
              <div>
                <h3 className="text-lg font-medium mb-4">Select Treatment</h3>
                <div className="space-y-3">
                  {treatments.map((treatment) => (
                    <Card
                      key={treatment.id}
                      className={`cursor-pointer transition-all ${
                        selectedTreatment?.id === treatment.id
                          ? "ring-2 ring-indigo-500 bg-indigo-50"
                          : "hover:shadow-md"
                      }`}
                      onClick={() => handleTreatmentSelect(treatment)}
                    >
                      <CardHeader className="pb-3">
                        <div className="flex justify-between items-start">
                          <div>
                            <CardTitle className="text-base">{treatment.name}</CardTitle>
                            {treatment.description && (
                              <CardDescription className="text-sm mt-1">{treatment.description}</CardDescription>
                            )}
                            <p className="text-sm text-gray-500 mt-1">{treatment.duration_minutes} minutes</p>
                          </div>
                          <Badge variant="secondary">${treatment.base_price}</Badge>
                        </div>
                      </CardHeader>
                    </Card>
                  ))}
                </div>
              </div>
            )}

            {selectedTreatment && addons.length > 0 && existingClient?.is_lead && (
              <div>
                <h3 className="text-lg font-medium mb-4">Add-ons (Available for New Clients)</h3>
                <div className="space-y-3">
                  {addons.map((addon) => (
                    <div key={addon.id} className="flex items-center space-x-3 p-3 border rounded-lg">
                      <Checkbox
                        id={addon.id}
                        checked={selectedAddons.includes(addon.id)}
                        onCheckedChange={(checked) => {
                          if (checked) {
                            setSelectedAddons([...selectedAddons, addon.id])
                          } else {
                            setSelectedAddons(selectedAddons.filter((id) => id !== addon.id))
                          }
                        }}
                      />
                      <div className="flex-1">
                        <Label htmlFor={addon.id} className="font-medium">
                          {addon.name}
                        </Label>
                        {addon.description && <p className="text-sm text-gray-600">{addon.description}</p>}
                      </div>
                      <Badge variant="outline">${addon.price}</Badge>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {selectedTreatment && (
              <div className="bg-gray-50 p-4 rounded-lg">
                <div className="flex justify-between items-center">
                  <span className="font-medium">Total Amount:</span>
                  <span className="text-xl font-bold text-indigo-600">${totalAmount}</span>
                </div>
              </div>
            )}
          </div>
        )

      case 2:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Client Information</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="email">Email *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={clientData.email}
                    onChange={(e) => setClientData({ ...clientData, email: e.target.value })}
                    onBlur={checkExistingClient}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="phone">Phone</Label>
                  <Input
                    id="phone"
                    type="tel"
                    value={clientData.phone}
                    onChange={(e) => setClientData({ ...clientData, phone: e.target.value })}
                    onBlur={checkExistingClient}
                  />
                </div>
                <div>
                  <Label htmlFor="first_name">First Name *</Label>
                  <Input
                    id="first_name"
                    value={clientData.first_name}
                    onChange={(e) => setClientData({ ...clientData, first_name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="last_name">Last Name *</Label>
                  <Input
                    id="last_name"
                    value={clientData.last_name}
                    onChange={(e) => setClientData({ ...clientData, last_name: e.target.value })}
                    required
                  />
                </div>
                <div>
                  <Label htmlFor="date_of_birth">Date of Birth</Label>
                  <Input
                    id="date_of_birth"
                    type="date"
                    value={clientData.date_of_birth}
                    onChange={(e) => setClientData({ ...clientData, date_of_birth: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="address">Address</Label>
                  <Input
                    id="address"
                    value={clientData.address}
                    onChange={(e) => setClientData({ ...clientData, address: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="city">City</Label>
                  <Input
                    id="city"
                    value={clientData.city}
                    onChange={(e) => setClientData({ ...clientData, city: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="state">State</Label>
                  <Input
                    id="state"
                    value={clientData.state}
                    onChange={(e) => setClientData({ ...clientData, state: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="zip_code">ZIP Code</Label>
                  <Input
                    id="zip_code"
                    value={clientData.zip_code}
                    onChange={(e) => setClientData({ ...clientData, zip_code: e.target.value })}
                  />
                </div>
              </div>

              <Separator className="my-6" />

              <h4 className="font-medium mb-4">Emergency Contact</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="emergency_contact_name">Emergency Contact Name</Label>
                  <Input
                    id="emergency_contact_name"
                    value={clientData.emergency_contact_name}
                    onChange={(e) => setClientData({ ...clientData, emergency_contact_name: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="emergency_contact_phone">Emergency Contact Phone</Label>
                  <Input
                    id="emergency_contact_phone"
                    type="tel"
                    value={clientData.emergency_contact_phone}
                    onChange={(e) => setClientData({ ...clientData, emergency_contact_phone: e.target.value })}
                  />
                </div>
              </div>
            </div>

            {existingClient && (
              <Alert>
                <User className="h-4 w-4" />
                <AlertDescription>
                  <strong>Returning Client Found!</strong>
                  <br />
                  {existingClient.first_name} {existingClient.last_name} has visited {existingClient.total_visits} time
                  {existingClient.total_visits !== 1 ? "s" : ""} before.
                </AlertDescription>
              </Alert>
            )}

            {clientHistory.length > 0 && (
              <div>
                <h4 className="font-medium mb-3">Previous Visits</h4>
                <ScrollArea className="h-32">
                  <div className="space-y-2">
                    {clientHistory.map((visit, index) => (
                      <div key={index} className="text-sm p-2 bg-gray-50 rounded">
                        <div className="font-medium">{visit.treatment?.name}</div>
                        <div className="text-gray-600">
                          {new Date(visit.created_at).toLocaleDateString()} • {visit.location?.name}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </div>
            )}
          </div>
        )

      case 3:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Medical History</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="medical_conditions">Medical Conditions</Label>
                  <Textarea
                    id="medical_conditions"
                    placeholder="Please list any medical conditions, surgeries, or ongoing health issues..."
                    value={medicalData.medical_conditions}
                    onChange={(e) => setMedicalData({ ...medicalData, medical_conditions: e.target.value })}
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="medications">Current Medications</Label>
                  <Textarea
                    id="medications"
                    placeholder="Please list all medications, supplements, and vitamins you are currently taking..."
                    value={medicalData.medications}
                    onChange={(e) => setMedicalData({ ...medicalData, medications: e.target.value })}
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="allergies">Allergies</Label>
                  <Textarea
                    id="allergies"
                    placeholder="Please list any known allergies to medications, foods, or skincare products..."
                    value={medicalData.allergies}
                    onChange={(e) => setMedicalData({ ...medicalData, allergies: e.target.value })}
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="previous_treatments">Previous Aesthetic Treatments</Label>
                  <Textarea
                    id="previous_treatments"
                    placeholder="Please describe any previous aesthetic treatments, procedures, or skincare routines..."
                    value={medicalData.previous_treatments}
                    onChange={(e) => setMedicalData({ ...medicalData, previous_treatments: e.target.value })}
                    rows={3}
                  />
                </div>
              </div>
            </div>
          </div>
        )

      case 4:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Treatment Preferences</h3>
              <div className="space-y-4">
                <div>
                  <Label htmlFor="skin_concerns">Primary Skin Concerns</Label>
                  <Textarea
                    id="skin_concerns"
                    placeholder="What are your main skin concerns or areas you'd like to address?"
                    value={preferencesData.skin_concerns}
                    onChange={(e) => setPreferencesData({ ...preferencesData, skin_concerns: e.target.value })}
                    rows={3}
                  />
                </div>
                <div>
                  <Label htmlFor="treatment_goals">Treatment Goals</Label>
                  <Textarea
                    id="treatment_goals"
                    placeholder="What are your goals for this treatment and future treatments?"
                    value={preferencesData.treatment_goals}
                    onChange={(e) => setPreferencesData({ ...preferencesData, treatment_goals: e.target.value })}
                    rows={3}
                  />
                </div>
                <div>
                  <Label>Preferred Communication Method</Label>
                  <RadioGroup
                    value={preferencesData.communication_preference}
                    onValueChange={(value) =>
                      setPreferencesData({ ...preferencesData, communication_preference: value })
                    }
                    className="mt-2"
                  >
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="email" id="email-pref" />
                      <Label htmlFor="email-pref">Email</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="phone" id="phone-pref" />
                      <Label htmlFor="phone-pref">Phone</Label>
                    </div>
                    <div className="flex items-center space-x-2">
                      <RadioGroupItem value="text" id="text-pref" />
                      <Label htmlFor="text-pref">Text Message</Label>
                    </div>
                  </RadioGroup>
                </div>
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="marketing_consent"
                    checked={preferencesData.marketing_consent}
                    onCheckedChange={(checked) =>
                      setPreferencesData({ ...preferencesData, marketing_consent: checked as boolean })
                    }
                  />
                  <Label htmlFor="marketing_consent" className="text-sm">
                    I would like to receive promotional offers and updates about new treatments
                  </Label>
                </div>
              </div>
            </div>
          </div>
        )

      case 5:
        return (
          <div className="space-y-6">
            <div>
              <h3 className="text-lg font-medium mb-4">Consent & Agreement</h3>
              <div className="space-y-4">
                <div className="p-4 border rounded-lg bg-gray-50">
                  <h4 className="font-medium mb-2">Treatment Summary</h4>
                  <div className="text-sm space-y-1">
                    <p>
                      <strong>Treatment:</strong> {selectedTreatment?.name}
                    </p>
                    <p>
                      <strong>Duration:</strong> {selectedTreatment?.duration_minutes} minutes
                    </p>
                    <p>
                      <strong>Base Price:</strong> ${selectedTreatment?.base_price}
                    </p>
                    {selectedAddons.length > 0 && (
                      <div>
                        <strong>Add-ons:</strong>
                        <ul className="ml-4 mt-1">
                          {selectedAddons.map((addonId) => {
                            const addon = addons.find((a) => a.id === addonId)
                            return addon ? (
                              <li key={addonId}>
                                {addon.name} - ${addon.price}
                              </li>
                            ) : null
                          })}
                        </ul>
                      </div>
                    )}
                    <p className="text-lg font-bold text-indigo-600 pt-2">
                      <strong>Total: ${totalAmount}</strong>
                    </p>
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="terms_accepted"
                      checked={consentData.terms_accepted}
                      onCheckedChange={(checked) =>
                        setConsentData({ ...consentData, terms_accepted: checked as boolean })
                      }
                    />
                    <Label htmlFor="terms_accepted" className="text-sm leading-relaxed">
                      I have read and agree to the terms and conditions of treatment. I understand the risks, benefits,
                      and alternatives to the proposed treatment.
                    </Label>
                  </div>

                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="privacy_accepted"
                      checked={consentData.privacy_accepted}
                      onCheckedChange={(checked) =>
                        setConsentData({ ...consentData, privacy_accepted: checked as boolean })
                      }
                    />
                    <Label htmlFor="privacy_accepted" className="text-sm leading-relaxed">
                      I acknowledge that I have read and understand the privacy policy and consent to the collection and
                      use of my personal information as described.
                    </Label>
                  </div>

                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="consent_given"
                      checked={consentData.consent_given}
                      onCheckedChange={(checked) =>
                        setConsentData({ ...consentData, consent_given: checked as boolean })
                      }
                    />
                    <Label htmlFor="consent_given" className="text-sm leading-relaxed">
                      I give my informed consent for the treatment described above and acknowledge that no guarantee has
                      been made regarding the outcome of treatment.
                    </Label>
                  </div>
                </div>

                <div>
                  <Label htmlFor="consent_signature">Digital Signature *</Label>
                  <Input
                    id="consent_signature"
                    placeholder="Type your full name as your digital signature"
                    value={consentData.consent_signature}
                    onChange={(e) => setConsentData({ ...consentData, consent_signature: e.target.value })}
                    required
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    By typing your name above, you are providing your digital signature and consent.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )

      default:
        return null
    }
  }

  return (
    <div className="max-w-4xl mx-auto p-4 lg:p-8">
      {/* Progress Steps */}
      <div className="mb-8">
        <div className="flex items-center justify-between">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <div
                className={`flex items-center justify-center w-10 h-10 rounded-full border-2 ${
                  currentStep >= step.id
                    ? "bg-indigo-600 border-indigo-600 text-white"
                    : "border-gray-300 text-gray-500"
                }`}
              >
                {currentStep > step.id ? <Check className="h-5 w-5" /> : <step.icon className="h-5 w-5" />}
              </div>
              <div className="ml-3 hidden sm:block">
                <p className={`text-sm font-medium ${currentStep >= step.id ? "text-indigo-600" : "text-gray-500"}`}>
                  {step.name}
                </p>
              </div>
              {index < steps.length - 1 && (
                <div
                  className={`hidden sm:block w-16 h-0.5 ml-4 ${
                    currentStep > step.id ? "bg-indigo-600" : "bg-gray-300"
                  }`}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Form Content */}
      <Card>
        <CardHeader>
          <CardTitle>
            Step {currentStep}: {steps[currentStep - 1].name}
          </CardTitle>
          <CardDescription>Complete this step to continue with your first visit form</CardDescription>
        </CardHeader>
        <CardContent>
          {error && (
            <Alert variant="destructive" className="mb-6">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="h-6 w-6 animate-spin mr-2" />
              <span>Loading...</span>
            </div>
          ) : (
            renderStepContent()
          )}
        </CardContent>
      </Card>

      {/* Navigation Buttons */}
      <div className="flex justify-between mt-6">
        <Button
          variant="outline"
          onClick={handlePrevious}
          disabled={currentStep === 1 || loading}
          className="min-h-[44px] bg-transparent"
        >
          <ChevronLeft className="h-4 w-4 mr-2" />
          Previous
        </Button>

        <Button onClick={handleNext} disabled={loading} className="min-h-[44px]">
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : currentStep === 5 ? (
            <>
              Complete Form
              <Check className="h-4 w-4 ml-2" />
            </>
          ) : (
            <>
              Next
              <ChevronRight className="h-4 w-4 ml-2" />
            </>
          )}
        </Button>
      </div>
    </div>
  )
}
