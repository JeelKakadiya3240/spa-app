'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Users, Calendar, DollarSign, TrendingUp, Clock, MapPin, Phone, Mail, CheckCircle, AlertCircle, XCircle } from 'lucide-react'
import { getCurrentUser, type UserProfile } from '@/lib/auth'
import { isDevelopmentMode, generateMockData } from '@/lib/dev-mode'

export default function DashboardPage() {
  const [user, setUser] = useState<UserProfile | null>(null)
  const [loading, setLoading] = useState(true)
  const [mockData, setMockData] = useState<any>({})

  useEffect(() => {
    const loadUserAndData = async () => {
      try {
        const result = await getCurrentUser()
        if (result.success && result.user) {
          setUser(result.user)
        }

        // Load mock data in development mode
        if (isDevelopmentMode()) {
          setMockData({
            locations: generateMockData.locations(),
            treatments: generateMockData.treatments(),
            clients: generateMockData.clients(),
            appointments: generateMockData.appointments()
          })
        }
      } catch (error) {
        console.error('Error loading dashboard data:', error)
      } finally {
        setLoading(false)
      }
    }

    loadUserAndData()
  }, [])

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    )
  }

  const stats = [
    {
      title: 'Total Clients',
      value: isDevelopmentMode() ? mockData.clients?.length || 0 : '1,234',
      change: '+12%',
      icon: Users,
      color: 'text-blue-600'
    },
    {
      title: 'Today\'s Appointments',
      value: isDevelopmentMode() ? mockData.appointments?.length || 0 : '23',
      change: '+5%',
      icon: Calendar,
      color: 'text-green-600'
    },
    {
      title: 'Monthly Revenue',
      value: '$12,450',
      change: '+18%',
      icon: DollarSign,
      color: 'text-purple-600'
    },
    {
      title: 'Active Locations',
      value: isDevelopmentMode() ? mockData.locations?.length || 0 : '3',
      change: '0%',
      icon: MapPin,
      color: 'text-orange-600'
    }
  ]

  const recentActivity = [
    {
      id: 1,
      type: 'appointment',
      message: 'New appointment booked by John Doe',
      time: '5 minutes ago',
      status: 'success',
      icon: CheckCircle
    },
    {
      id: 2,
      type: 'client',
      message: 'Jane Smith updated her profile',
      time: '15 minutes ago',
      status: 'info',
      icon: Users
    },
    {
      id: 3,
      type: 'payment',
      message: 'Payment received for Swedish Massage',
      time: '1 hour ago',
      status: 'success',
      icon: DollarSign
    },
    {
      id: 4,
      type: 'alert',
      message: 'Room 3 equipment needs maintenance',
      time: '2 hours ago',
      status: 'warning',
      icon: AlertCircle
    }
  ]

  return (
    <div className="space-y-6">
      {/* Welcome Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Welcome back, {user?.full_name || 'Admin User'}!
          </h1>
          <p className="text-gray-600 mt-1">
            Here's what's happening at your spa today
          </p>
          {isDevelopmentMode() && (
            <Badge variant="outline" className="mt-2 bg-yellow-50 text-yellow-700 border-yellow-200">
              🔧 Using Mock Data in Development Mode
            </Badge>
          )}
        </div>
        <div className="text-right">
          <p className="text-sm text-gray-500">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              year: 'numeric', 
              month: 'long', 
              day: 'numeric' 
            })}
          </p>
          <p className="text-lg font-semibold text-gray-900">
            {new Date().toLocaleTimeString('en-US', { 
              hour: '2-digit', 
              minute: '2-digit' 
            })}
          </p>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {stats.map((stat, index) => (
          <Card key={index} className="hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                {stat.title}
              </CardTitle>
              <stat.icon className={`h-4 w-4 ${stat.color}`} />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{stat.value}</div>
              <p className="text-xs text-gray-500 flex items-center mt-1">
                <TrendingUp className="h-3 w-3 mr-1" />
                {stat.change} from last month
              </p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Main Content Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Recent Activity */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5" />
              Recent Activity
            </CardTitle>
            <CardDescription>
              Latest updates from your spa management system
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentActivity.map((activity) => (
                <div key={activity.id} className="flex items-start gap-3 p-3 rounded-lg bg-gray-50">
                  <div className={`p-1 rounded-full ${
                    activity.status === 'success' ? 'bg-green-100 text-green-600' :
                    activity.status === 'warning' ? 'bg-yellow-100 text-yellow-600' :
                    'bg-blue-100 text-blue-600'
                  }`}>
                    <activity.icon className="h-4 w-4" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {activity.message}
                    </p>
                    <p className="text-xs text-gray-500">{activity.time}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
            <CardDescription>
              Common tasks and shortcuts
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <Button className="w-full justify-start" variant="outline">
              <Calendar className="h-4 w-4 mr-2" />
              Book New Appointment
            </Button>
            <Button className="w-full justify-start" variant="outline">
              <Users className="h-4 w-4 mr-2" />
              Add New Client
            </Button>
            <Button className="w-full justify-start" variant="outline">
              <MapPin className="h-4 w-4 mr-2" />
              Manage Locations
            </Button>
            <Button className="w-full justify-start" variant="outline">
              <DollarSign className="h-4 w-4 mr-2" />
              View Reports
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Today's Schedule Preview */}
      {isDevelopmentMode() && mockData.appointments && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Calendar className="h-5 w-5" />
              Today's Appointments
            </CardTitle>
            <CardDescription>
              Upcoming appointments for today
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {mockData.appointments.slice(0, 3).map((appointment: any, index: number) => (
                <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                  <div className="flex items-center gap-3">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <div>
                      <p className="font-medium">{appointment.client_name}</p>
                      <p className="text-sm text-gray-600">{appointment.treatment_name}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium">{appointment.start_time}</p>
                    <p className="text-xs text-gray-500">{appointment.duration} min</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
