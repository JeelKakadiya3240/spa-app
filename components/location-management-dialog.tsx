"use client"

import { useState, useEffect } from "react"
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { ScrollArea } from "@/components/ui/scroll-area"
import { toast } from "@/hooks/use-toast"
import { MapPin, Phone, Mail, Users, Scissors, Edit2, Save, X, Plus, DollarSign, Clock, Star } from "lucide-react"
import {
  getLocationById,
  updateLocation,
  getLocationStaff,
  getLocationTreatments,
  updateLocationTreatment,
} from "@/lib/locations"
import { createUser, updateUser, type UserProfile, type UserRole } from "@/lib/user"
import { getAllTreatments } from "@/lib/treatments"

interface LocationManagementDialogProps {
  locationId: string | null
  isOpen: boolean
  onClose: () => void
  onLocationUpdated: () => void
}

interface Location {
  id: string
  name: string
  address: string
  city: string
  state: string
  zip_code: string
  phone: string
  email: string
  is_active: boolean
  created_at: string
  updated_at: string
}

interface Treatment {
  id: string
  name: string
  description: string
  duration: number
  base_price: number
  category: string
  is_active: boolean
}

interface LocationTreatment {
  id: string
  location_id: string
  treatment_id: string
  is_enabled: boolean
  custom_price?: number
  custom_duration?: number
  treatment: Treatment
}

interface StaffMember extends UserProfile {
  location?: {
    id: string
    name: string
    city: string
    state: string
  }
}

export function LocationManagementDialog({
  locationId,
  isOpen,
  onClose,
  onLocationUpdated,
}: LocationManagementDialogProps) {
  const [location, setLocation] = useState<Location | null>(null)
  const [staff, setStaff] = useState<StaffMember[]>([])
  const [locationTreatments, setLocationTreatments] = useState<LocationTreatment[]>([])
  const [allTreatments, setAllTreatments] = useState<Treatment[]>([])
  const [loading, setLoading] = useState(false)
  const [isEditing, setIsEditing] = useState(false)
  const [editedLocation, setEditedLocation] = useState<Partial<Location>>({})
  const [activeTab, setActiveTab] = useState("overview")

  // New user form state
  const [showNewUserForm, setShowNewUserForm] = useState(false)
  const [newUserData, setNewUserData] = useState({
    email: "",
    first_name: "",
    last_name: "",
    role: "aesthetician" as UserRole,
    password: "",
  })

  useEffect(() => {
    if (isOpen && locationId) {
      loadLocationData()
    }
  }, [isOpen, locationId])

  const loadLocationData = async () => {
    if (!locationId) return

    setLoading(true)
    try {
      // Load location details
      const locationResult = await getLocationById(locationId)
      if (locationResult.success && locationResult.location) {
        setLocation(locationResult.location)
        setEditedLocation(locationResult.location)
      }

      // Load staff
      const staffResult = await getLocationStaff(locationId)
      if (staffResult.success) {
        setStaff(staffResult.staff || [])
      }

      // Load location treatments
      const treatmentsResult = await getLocationTreatments(locationId)
      if (treatmentsResult.success) {
        setLocationTreatments(treatmentsResult.treatments || [])
      }

      // Load all treatments for assignment
      const allTreatmentsResult = await getAllTreatments()
      if (allTreatmentsResult.success) {
        setAllTreatments(allTreatmentsResult.treatments || [])
      }
    } catch (error) {
      console.error("Error loading location data:", error)
      toast({
        title: "Error",
        description: "Failed to load location data",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleSaveLocation = async () => {
    if (!locationId || !editedLocation) return

    setLoading(true)
    try {
      const result = await updateLocation(locationId, editedLocation)
      if (result.success) {
        setLocation({ ...location!, ...editedLocation })
        setIsEditing(false)
        onLocationUpdated()
        toast({
          title: "Success",
          description: "Location updated successfully",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update location",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update location",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleCreateUser = async () => {
    if (!locationId) return

    setLoading(true)
    try {
      const result = await createUser({
        ...newUserData,
        location_id: locationId,
      })

      if (result.success) {
        setShowNewUserForm(false)
        setNewUserData({
          email: "",
          first_name: "",
          last_name: "",
          role: "aesthetician",
          password: "",
        })
        await loadLocationData() // Reload staff
        toast({
          title: "Success",
          description: "User created successfully",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to create user",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to create user",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateStaffMember = async (userId: string, updates: Partial<UserProfile>) => {
    setLoading(true)
    try {
      const result = await updateUser(userId, updates)
      if (result.success) {
        await loadLocationData() // Reload staff
        toast({
          title: "Success",
          description: "Staff member updated successfully",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update staff member",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update staff member",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleToggleTreatment = async (treatmentId: string, enabled: boolean) => {
    if (!locationId) return

    setLoading(true)
    try {
      const result = await updateLocationTreatment(locationId, treatmentId, {
        is_enabled: enabled,
      })

      if (result.success) {
        await loadLocationData() // Reload treatments
        toast({
          title: "Success",
          description: `Treatment ${enabled ? "enabled" : "disabled"} successfully`,
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update treatment",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update treatment",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  const handleUpdateTreatmentPrice = async (treatmentId: string, customPrice: number) => {
    if (!locationId) return

    setLoading(true)
    try {
      const result = await updateLocationTreatment(locationId, treatmentId, {
        custom_price: customPrice,
      })

      if (result.success) {
        await loadLocationData() // Reload treatments
        toast({
          title: "Success",
          description: "Treatment price updated successfully",
        })
      } else {
        toast({
          title: "Error",
          description: result.error || "Failed to update treatment price",
          variant: "destructive",
        })
      }
    } catch (error) {
      toast({
        title: "Error",
        description: "Failed to update treatment price",
        variant: "destructive",
      })
    } finally {
      setLoading(false)
    }
  }

  if (!location) {
    return null
  }

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] flex flex-col">
        <DialogHeader className="flex-shrink-0">
          <DialogTitle className="flex items-center gap-2">
            <MapPin className="h-5 w-5" />
            {location.name}
            <Badge variant={location.is_active ? "default" : "secondary"}>
              {location.is_active ? "Active" : "Inactive"}
            </Badge>
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 overflow-hidden">
          <Tabs value={activeTab} onValueChange={setActiveTab} className="h-full flex flex-col">
            <TabsList className="grid w-full grid-cols-3 flex-shrink-0">
              <TabsTrigger value="overview">Overview</TabsTrigger>
              <TabsTrigger value="staff">Staff ({staff.length})</TabsTrigger>
              <TabsTrigger value="treatments">Treatments ({locationTreatments.length})</TabsTrigger>
            </TabsList>

            <div className="flex-1 overflow-hidden">
              <TabsContent value="overview" className="h-full">
                <ScrollArea className="h-full pr-4">
                  <div className="space-y-6">
                    {/* Location Details Card */}
                    <Card>
                      <CardHeader className="flex flex-row items-center justify-between">
                        <div>
                          <CardTitle>Location Details</CardTitle>
                          <CardDescription>Manage location information and settings</CardDescription>
                        </div>
                        {!isEditing ? (
                          <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
                            <Edit2 className="h-4 w-4 mr-2" />
                            Edit
                          </Button>
                        ) : (
                          <div className="flex gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => {
                                setIsEditing(false)
                                setEditedLocation(location)
                              }}
                            >
                              <X className="h-4 w-4 mr-2" />
                              Cancel
                            </Button>
                            <Button size="sm" onClick={handleSaveLocation} disabled={loading}>
                              <Save className="h-4 w-4 mr-2" />
                              Save
                            </Button>
                          </div>
                        )}
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <Label htmlFor="name">Location Name</Label>
                            {isEditing ? (
                              <Input
                                id="name"
                                value={editedLocation.name || ""}
                                onChange={(e) => setEditedLocation({ ...editedLocation, name: e.target.value })}
                              />
                            ) : (
                              <p className="text-sm font-medium">{location.name}</p>
                            )}
                          </div>
                          <div>
                            <Label htmlFor="phone">Phone</Label>
                            {isEditing ? (
                              <Input
                                id="phone"
                                value={editedLocation.phone || ""}
                                onChange={(e) => setEditedLocation({ ...editedLocation, phone: e.target.value })}
                              />
                            ) : (
                              <p className="text-sm font-medium flex items-center gap-2">
                                <Phone className="h-4 w-4" />
                                {location.phone}
                              </p>
                            )}
                          </div>
                        </div>

                        <div>
                          <Label htmlFor="address">Address</Label>
                          {isEditing ? (
                            <Input
                              id="address"
                              value={editedLocation.address || ""}
                              onChange={(e) => setEditedLocation({ ...editedLocation, address: e.target.value })}
                            />
                          ) : (
                            <p className="text-sm font-medium">{location.address}</p>
                          )}
                        </div>

                        <div className="grid grid-cols-3 gap-4">
                          <div>
                            <Label htmlFor="city">City</Label>
                            {isEditing ? (
                              <Input
                                id="city"
                                value={editedLocation.city || ""}
                                onChange={(e) => setEditedLocation({ ...editedLocation, city: e.target.value })}
                              />
                            ) : (
                              <p className="text-sm font-medium">{location.city}</p>
                            )}
                          </div>
                          <div>
                            <Label htmlFor="state">State</Label>
                            {isEditing ? (
                              <Input
                                id="state"
                                value={editedLocation.state || ""}
                                onChange={(e) => setEditedLocation({ ...editedLocation, state: e.target.value })}
                              />
                            ) : (
                              <p className="text-sm font-medium">{location.state}</p>
                            )}
                          </div>
                          <div>
                            <Label htmlFor="zip">ZIP Code</Label>
                            {isEditing ? (
                              <Input
                                id="zip"
                                value={editedLocation.zip_code || ""}
                                onChange={(e) => setEditedLocation({ ...editedLocation, zip_code: e.target.value })}
                              />
                            ) : (
                              <p className="text-sm font-medium">{location.zip_code}</p>
                            )}
                          </div>
                        </div>

                        <div>
                          <Label htmlFor="email">Email</Label>
                          {isEditing ? (
                            <Input
                              id="email"
                              type="email"
                              value={editedLocation.email || ""}
                              onChange={(e) => setEditedLocation({ ...editedLocation, email: e.target.value })}
                            />
                          ) : (
                            <p className="text-sm font-medium flex items-center gap-2">
                              <Mail className="h-4 w-4" />
                              {location.email}
                            </p>
                          )}
                        </div>

                        {isEditing && (
                          <div className="flex items-center space-x-2">
                            <Switch
                              id="is_active"
                              checked={editedLocation.is_active ?? location.is_active}
                              onCheckedChange={(checked) =>
                                setEditedLocation({ ...editedLocation, is_active: checked })
                              }
                            />
                            <Label htmlFor="is_active">Location Active</Label>
                          </div>
                        )}
                      </CardContent>
                    </Card>

                    {/* Quick Stats */}
                    <div className="grid grid-cols-3 gap-4">
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2">
                            <Users className="h-5 w-5 text-blue-500" />
                            <div>
                              <p className="text-2xl font-bold">{staff.length}</p>
                              <p className="text-sm text-muted-foreground">Staff Members</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2">
                            <Scissors className="h-5 w-5 text-green-500" />
                            <div>
                              <p className="text-2xl font-bold">
                                {locationTreatments.filter((t) => t.is_enabled).length}
                              </p>
                              <p className="text-sm text-muted-foreground">Active Treatments</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                      <Card>
                        <CardContent className="p-4">
                          <div className="flex items-center gap-2">
                            <Star className="h-5 w-5 text-yellow-500" />
                            <div>
                              <p className="text-2xl font-bold">4.8</p>
                              <p className="text-sm text-muted-foreground">Average Rating</p>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="staff" className="h-full">
                <ScrollArea className="h-full pr-4">
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <div>
                        <h3 className="text-lg font-semibold">Staff Management</h3>
                        <p className="text-sm text-muted-foreground">Manage staff assignments for this location</p>
                      </div>
                      <Button onClick={() => setShowNewUserForm(true)}>
                        <Plus className="h-4 w-4 mr-2" />
                        Add Staff
                      </Button>
                    </div>

                    {showNewUserForm && (
                      <Card>
                        <CardHeader>
                          <CardTitle>Add New Staff Member</CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor="first_name">First Name</Label>
                              <Input
                                id="first_name"
                                value={newUserData.first_name}
                                onChange={(e) => setNewUserData({ ...newUserData, first_name: e.target.value })}
                              />
                            </div>
                            <div>
                              <Label htmlFor="last_name">Last Name</Label>
                              <Input
                                id="last_name"
                                value={newUserData.last_name}
                                onChange={(e) => setNewUserData({ ...newUserData, last_name: e.target.value })}
                              />
                            </div>
                          </div>
                          <div>
                            <Label htmlFor="email">Email</Label>
                            <Input
                              id="email"
                              type="email"
                              value={newUserData.email}
                              onChange={(e) => setNewUserData({ ...newUserData, email: e.target.value })}
                            />
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label htmlFor="role">Role</Label>
                              <Select
                                value={newUserData.role}
                                onValueChange={(value: UserRole) => setNewUserData({ ...newUserData, role: value })}
                              >
                                <SelectTrigger>
                                  <SelectValue />
                                </SelectTrigger>
                                <SelectContent>
                                  <SelectItem value="aesthetician">Aesthetician</SelectItem>
                                  <SelectItem value="consultant">Consultant</SelectItem>
                                  <SelectItem value="office">Office Staff</SelectItem>
                                </SelectContent>
                              </Select>
                            </div>
                            <div>
                              <Label htmlFor="password">Temporary Password</Label>
                              <Input
                                id="password"
                                type="password"
                                value={newUserData.password}
                                onChange={(e) => setNewUserData({ ...newUserData, password: e.target.value })}
                              />
                            </div>
                          </div>
                          <div className="flex gap-2">
                            <Button onClick={handleCreateUser} disabled={loading}>
                              Create User
                            </Button>
                            <Button variant="outline" onClick={() => setShowNewUserForm(false)}>
                              Cancel
                            </Button>
                          </div>
                        </CardContent>
                      </Card>
                    )}

                    <div className="space-y-3">
                      {staff.map((member) => (
                        <Card key={member.id}>
                          <CardContent className="p-4">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="h-10 w-10 rounded-full bg-gradient-to-r from-blue-500 to-purple-500 flex items-center justify-center text-white font-semibold">
                                  {member.first_name[0]}
                                  {member.last_name[0]}
                                </div>
                                <div>
                                  <p className="font-medium">
                                    {member.first_name} {member.last_name}
                                  </p>
                                  <p className="text-sm text-muted-foreground">{member.email}</p>
                                </div>
                              </div>
                              <div className="flex items-center gap-2">
                                <Badge variant={member.role === "admin" ? "default" : "secondary"}>{member.role}</Badge>
                                <Badge variant={member.is_active ? "default" : "destructive"}>
                                  {member.is_active ? "Active" : "Inactive"}
                                </Badge>
                                <Button
                                  variant="outline"
                                  size="sm"
                                  onClick={() => handleUpdateStaffMember(member.id, { is_active: !member.is_active })}
                                >
                                  {member.is_active ? "Deactivate" : "Activate"}
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      ))}
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>

              <TabsContent value="treatments" className="h-full">
                <ScrollArea className="h-full pr-4">
                  <div className="space-y-4">
                    <div>
                      <h3 className="text-lg font-semibold">Treatment Management</h3>
                      <p className="text-sm text-muted-foreground">
                        Configure which treatments are available at this location
                      </p>
                    </div>

                    <div className="space-y-3">
                      {allTreatments.map((treatment) => {
                        const locationTreatment = locationTreatments.find((lt) => lt.treatment_id === treatment.id)
                        const isEnabled = locationTreatment?.is_enabled || false
                        const customPrice = locationTreatment?.custom_price

                        return (
                          <Card key={treatment.id}>
                            <CardContent className="p-4">
                              <div className="flex items-center justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-3">
                                    <Switch
                                      checked={isEnabled}
                                      onCheckedChange={(checked) => handleToggleTreatment(treatment.id, checked)}
                                    />
                                    <div>
                                      <p className="font-medium">{treatment.name}</p>
                                      <p className="text-sm text-muted-foreground">{treatment.description}</p>
                                    </div>
                                  </div>
                                </div>
                                <div className="flex items-center gap-4">
                                  <div className="text-right">
                                    <div className="flex items-center gap-2">
                                      <Clock className="h-4 w-4" />
                                      <span className="text-sm">{treatment.duration} min</span>
                                    </div>
                                    <div className="flex items-center gap-2">
                                      <DollarSign className="h-4 w-4" />
                                      {isEnabled && customPrice ? (
                                        <div className="flex items-center gap-2">
                                          <Input
                                            type="number"
                                            value={customPrice}
                                            onChange={(e) =>
                                              handleUpdateTreatmentPrice(
                                                treatment.id,
                                                Number.parseFloat(e.target.value),
                                              )
                                            }
                                            className="w-20 h-8"
                                            step="0.01"
                                          />
                                        </div>
                                      ) : (
                                        <span className="text-sm">${treatment.base_price}</span>
                                      )}
                                    </div>
                                  </div>
                                  <Badge variant={treatment.category === "facial" ? "default" : "secondary"}>
                                    {treatment.category}
                                  </Badge>
                                </div>
                              </div>
                            </CardContent>
                          </Card>
                        )
                      })}
                    </div>
                  </div>
                </ScrollArea>
              </TabsContent>
            </div>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  )
}
