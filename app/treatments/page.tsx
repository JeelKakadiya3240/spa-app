"use client"

import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Stethoscope, Plus, Clock, User } from "lucide-react"
import { DashboardLayout } from "@/components/dashboard-layout"

export default function TreatmentsPage() {
  const treatments = [
    {
      id: 1,
      client: "Sarah Johnson",
      treatment: "Facial Treatment",
      date: "2024-01-15",
      status: "completed",
      notes: "Client responded well to treatment",
      nextAppointment: "2024-02-15",
    },
    {
      id: 2,
      client: "Michael Brown",
      treatment: "Laser Hair Removal",
      date: "2024-01-14",
      status: "in-progress",
      notes: "Session 3 of 6 completed",
      nextAppointment: "2024-02-14",
    },
    {
      id: 3,
      client: "Emma Davis",
      treatment: "Chemical Peel",
      date: "2024-01-12",
      status: "scheduled",
      notes: "First session scheduled",
      nextAppointment: "2024-01-20",
    },
  ]

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "completed":
        return <Badge variant="default">Completed</Badge>
      case "in-progress":
        return <Badge variant="secondary">In Progress</Badge>
      case "scheduled":
        return <Badge variant="outline">Scheduled</Badge>
      default:
        return <Badge variant="secondary">{status}</Badge>
    }
  }

  return (
    <DashboardLayout currentPath="/treatments">
      <div className="p-6">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Treatments</h1>
            <p className="text-gray-600">Manage active treatments and sessions</p>
          </div>
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            New Treatment Plan
          </Button>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Stethoscope className="h-5 w-5" />
              Active Treatments
            </CardTitle>
            <CardDescription>Current treatment plans and sessions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {treatments.map((treatment) => (
                <div key={treatment.id} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center space-x-3">
                      <User className="h-4 w-4 text-gray-500" />
                      <span className="font-medium">{treatment.client}</span>
                      {getStatusBadge(treatment.status)}
                    </div>
                    <div className="text-sm text-gray-600">{new Date(treatment.date).toLocaleDateString()}</div>
                  </div>
                  <div className="mb-3">
                    <h4 className="font-medium text-gray-900">{treatment.treatment}</h4>
                    <p className="text-sm text-gray-600 mt-1">{treatment.notes}</p>
                  </div>
                  <div className="flex items-center justify-between text-sm">
                    <div className="flex items-center space-x-1 text-gray-600">
                      <Clock className="h-3 w-3" />
                      <span>Next: {new Date(treatment.nextAppointment).toLocaleDateString()}</span>
                    </div>
                    <Button variant="outline" size="sm">
                      View Details
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  )
}
