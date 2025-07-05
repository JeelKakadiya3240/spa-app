"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Switch } from "@/components/ui/switch"
import { Separator } from "@/components/ui/separator"
import { Badge } from "@/components/ui/badge"
import { User, Bell, Shield, Palette, Save, Eye, EyeOff } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"
import { useState } from "react"

export default function SettingsPage() {
  const [showPassword, setShowPassword] = useState(false)
  const [settings, setSettings] = useState({
    // Profile settings
    firstName: "John",
    lastName: "Doe",
    email: "john.doe@jsospa.com",

    // Notification settings
    emailNotifications: true,
    appointmentReminders: true,
    marketingUpdates: false,
    pushNotifications: true,

    // Security settings
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
    twoFactorAuth: false,

    // Appearance settings
    darkMode: false,
    compactView: false,
    language: "en",
    timezone: "America/New_York",
  })

  const handleSettingChange = (key: string, value: any) => {
    setSettings((prev) => ({ ...prev, [key]: value }))
  }

  const handleSave = () => {
    // Handle save logic here
    console.log("Saving settings:", settings)
  }

  return (
    <DashboardLayout currentPath="/settings">
      <div className="space-responsive animate-fade-in">
        {/* Header */}
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between mb-6 md:mb-8">
          <div>
            <h1 className="text-responsive-xl font-bold text-gray-900">Settings</h1>
            <p className="text-responsive-sm text-gray-600 mt-1">Manage your account and application preferences</p>
          </div>
          <Button onClick={handleSave} className="touch-target btn-responsive">
            <Save className="h-4 w-4 mr-2" />
            Save Changes
          </Button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-responsive">
          {/* Settings Navigation - Mobile Tabs */}
          <div className="lg:col-span-1">
            <Card className="animate-slide-up">
              <CardHeader className="card-responsive pb-3">
                <CardTitle className="text-responsive-base">Settings Menu</CardTitle>
              </CardHeader>
              <CardContent className="px-4 md:px-6 pb-4 md:pb-6">
                <nav className="space-y-2">
                  <a
                    href="#profile"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors touch-manipulation"
                  >
                    <User className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Profile</span>
                  </a>
                  <a
                    href="#notifications"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors touch-manipulation"
                  >
                    <Bell className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Notifications</span>
                  </a>
                  <a
                    href="#security"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors touch-manipulation"
                  >
                    <Shield className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Security</span>
                  </a>
                  <a
                    href="#appearance"
                    className="flex items-center gap-3 p-3 rounded-lg hover:bg-gray-50 transition-colors touch-manipulation"
                  >
                    <Palette className="h-4 w-4 text-gray-500" />
                    <span className="text-sm font-medium">Appearance</span>
                  </a>
                </nav>
              </CardContent>
            </Card>
          </div>

          {/* Settings Content */}
          <div className="lg:col-span-2 space-y-4 md:space-y-6">
            {/* Profile Settings */}
            <Card id="profile" className="animate-slide-up" style={{ animationDelay: "0.1s" }}>
              <CardHeader className="card-responsive pb-3">
                <CardTitle className="text-responsive-base flex items-center gap-2">
                  <User className="h-4 w-4 md:h-5 md:w-5" />
                  Profile Settings
                </CardTitle>
                <CardDescription className="text-responsive-xs">Update your personal information</CardDescription>
              </CardHeader>
              <CardContent className="px-4 md:px-6 pb-4 md:pb-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="firstName" className="text-sm font-medium">
                      First Name
                    </Label>
                    <Input
                      id="firstName"
                      value={settings.firstName}
                      onChange={(e) => handleSettingChange("firstName", e.target.value)}
                      className="touch-target"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="lastName" className="text-sm font-medium">
                      Last Name
                    </Label>
                    <Input
                      id="lastName"
                      value={settings.lastName}
                      onChange={(e) => handleSettingChange("lastName", e.target.value)}
                      className="touch-target"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-sm font-medium">
                    Email
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    value={settings.email}
                    onChange={(e) => handleSettingChange("email", e.target.value)}
                    className="touch-target"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="language" className="text-sm font-medium">
                      Language
                    </Label>
                    <select
                      id="language"
                      value={settings.language}
                      onChange={(e) => handleSettingChange("language", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm touch-target bg-white"
                    >
                      <option value="en">English</option>
                      <option value="es">Spanish</option>
                      <option value="fr">French</option>
                    </select>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="timezone" className="text-sm font-medium">
                      Timezone
                    </Label>
                    <select
                      id="timezone"
                      value={settings.timezone}
                      onChange={(e) => handleSettingChange("timezone", e.target.value)}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md text-sm touch-target bg-white"
                    >
                      <option value="America/New_York">Eastern Time</option>
                      <option value="America/Chicago">Central Time</option>
                      <option value="America/Denver">Mountain Time</option>
                      <option value="America/Los_Angeles">Pacific Time</option>
                    </select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Notification Settings */}
            <Card id="notifications" className="animate-slide-up" style={{ animationDelay: "0.2s" }}>
              <CardHeader className="card-responsive pb-3">
                <CardTitle className="text-responsive-base flex items-center gap-2">
                  <Bell className="h-4 w-4 md:h-5 md:w-5" />
                  Notifications
                </CardTitle>
                <CardDescription className="text-responsive-xs">
                  Configure your notification preferences
                </CardDescription>
              </CardHeader>
              <CardContent className="px-4 md:px-6 pb-4 md:pb-6 space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Email Notifications</p>
                    <p className="text-xs text-gray-600">Receive notifications via email</p>
                  </div>
                  <Switch
                    checked={settings.emailNotifications}
                    onCheckedChange={(checked) => handleSettingChange("emailNotifications", checked)}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Appointment Reminders</p>
                    <p className="text-xs text-gray-600">Get reminded about upcoming appointments</p>
                  </div>
                  <Switch
                    checked={settings.appointmentReminders}
                    onCheckedChange={(checked) => handleSettingChange("appointmentReminders", checked)}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Push Notifications</p>
                    <p className="text-xs text-gray-600">Receive push notifications on your device</p>
                  </div>
                  <Switch
                    checked={settings.pushNotifications}
                    onCheckedChange={(checked) => handleSettingChange("pushNotifications", checked)}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Marketing Updates</p>
                    <p className="text-xs text-gray-600">Receive updates about new features</p>
                  </div>
                  <Switch
                    checked={settings.marketingUpdates}
                    onCheckedChange={(checked) => handleSettingChange("marketingUpdates", checked)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Security Settings */}
            <Card id="security" className="animate-slide-up" style={{ animationDelay: "0.3s" }}>
              <CardHeader className="card-responsive pb-3">
                <CardTitle className="text-responsive-base flex items-center gap-2">
                  <Shield className="h-4 w-4 md:h-5 md:w-5" />
                  Security
                </CardTitle>
                <CardDescription className="text-responsive-xs">Manage your account security</CardDescription>
              </CardHeader>
              <CardContent className="px-4 md:px-6 pb-4 md:pb-6 space-y-4">
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="currentPassword" className="text-sm font-medium">
                      Current Password
                    </Label>
                    <div className="relative">
                      <Input
                        id="currentPassword"
                        type={showPassword ? "text" : "password"}
                        value={settings.currentPassword}
                        onChange={(e) => handleSettingChange("currentPassword", e.target.value)}
                        className="touch-target pr-10"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                        onClick={() => setShowPassword(!showPassword)}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </Button>
                    </div>
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="newPassword" className="text-sm font-medium">
                      New Password
                    </Label>
                    <Input
                      id="newPassword"
                      type={showPassword ? "text" : "password"}
                      value={settings.newPassword}
                      onChange={(e) => handleSettingChange("newPassword", e.target.value)}
                      className="touch-target"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirmPassword" className="text-sm font-medium">
                      Confirm New Password
                    </Label>
                    <Input
                      id="confirmPassword"
                      type={showPassword ? "text" : "password"}
                      value={settings.confirmPassword}
                      onChange={(e) => handleSettingChange("confirmPassword", e.target.value)}
                      className="touch-target"
                    />
                  </div>
                </div>
                <Separator />
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Two-Factor Authentication</p>
                    <p className="text-xs text-gray-600">Add an extra layer of security to your account</p>
                    <Badge variant="outline" className="mt-1 text-xs">
                      {settings.twoFactorAuth ? "Enabled" : "Disabled"}
                    </Badge>
                  </div>
                  <Switch
                    checked={settings.twoFactorAuth}
                    onCheckedChange={(checked) => handleSettingChange("twoFactorAuth", checked)}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Appearance Settings */}
            <Card id="appearance" className="animate-slide-up" style={{ animationDelay: "0.4s" }}>
              <CardHeader className="card-responsive pb-3">
                <CardTitle className="text-responsive-base flex items-center gap-2">
                  <Palette className="h-4 w-4 md:h-5 md:w-5" />
                  Appearance
                </CardTitle>
                <CardDescription className="text-responsive-xs">Customize the look and feel</CardDescription>
              </CardHeader>
              <CardContent className="px-4 md:px-6 pb-4 md:pb-6 space-y-4">
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Dark Mode</p>
                    <p className="text-xs text-gray-600">Switch to dark theme</p>
                  </div>
                  <Switch
                    checked={settings.darkMode}
                    onCheckedChange={(checked) => handleSettingChange("darkMode", checked)}
                  />
                </div>
                <Separator />
                <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">Compact View</p>
                    <p className="text-xs text-gray-600">Use a more compact layout</p>
                  </div>
                  <Switch
                    checked={settings.compactView}
                    onCheckedChange={(checked) => handleSettingChange("compactView", checked)}
                  />
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  )
}
