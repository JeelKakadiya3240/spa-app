import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Skeleton } from "@/components/ui/skeleton"
import { Badge } from "@/components/ui/badge"
import { Key, CheckCircle, Settings } from "lucide-react"

export default function EnvironmentSetupLoading() {
  return (
    <div className="container mx-auto p-6 space-y-6">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96" />
        </div>
        <Badge variant="outline" className="gap-2">
          <Settings className="h-4 w-4" />
          <Skeleton className="h-4 w-20" />
        </Badge>
      </div>

      {/* Tabs Loading */}
      <div className="space-y-6">
        <div className="flex space-x-1 bg-muted p-1 rounded-lg">
          {["Quick Setup", "Step by Step", "Troubleshooting", "Verification"].map((tab, i) => (
            <div key={i} className="px-3 py-1.5 rounded-md">
              <Skeleton className="h-4 w-20" />
            </div>
          ))}
        </div>

        {/* Quick Setup Content Loading */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              <Skeleton className="h-6 w-48" />
            </CardTitle>
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-2">
                <Skeleton className="h-4 w-32" />
                <Skeleton className="h-10 w-full" />
              </div>
              <div className="space-y-2">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-10 w-full" />
              </div>
            </div>
            <div className="space-y-2">
              <Skeleton className="h-4 w-40" />
              <Skeleton className="h-10 w-full" />
            </div>

            <div className="flex gap-2">
              <Skeleton className="h-10 w-32" />
              <Skeleton className="h-10 w-40" />
            </div>
          </CardContent>
        </Card>

        {/* Generated .env.local File Loading */}
        <Card>
          <CardHeader>
            <Skeleton className="h-6 w-48" />
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[300px] w-full" />
          </CardContent>
        </Card>

        {/* Step by Step Loading */}
        <div className="grid gap-6">
          {[1, 2, 3, 4].map((step) => (
            <Card key={step}>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <div className="flex items-center justify-center w-6 h-6 rounded-full bg-blue-500 text-white text-sm">
                    {step}
                  </div>
                  <Skeleton className="h-6 w-48" />
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Skeleton className="h-4 w-full" />
                <div className="space-y-2">
                  {[1, 2, 3, 4].map((item) => (
                    <Skeleton key={item} className="h-4 w-3/4" />
                  ))}
                </div>
                <Skeleton className="h-10 w-48" />
              </CardContent>
            </Card>
          ))}
        </div>

        {/* Troubleshooting Loading */}
        <div className="grid gap-6">
          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-32 text-red-600" />
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3, 4].map((issue) => (
                <div key={issue}>
                  <Skeleton className="h-5 w-64 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <Skeleton className="h-6 w-24 text-green-600" />
            </CardHeader>
            <CardContent className="space-y-4">
              {[1, 2, 3, 4].map((solution) => (
                <div key={solution}>
                  <Skeleton className="h-5 w-48 mb-2" />
                  <Skeleton className="h-4 w-full" />
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Verification Loading */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CheckCircle className="h-5 w-5 text-green-500" />
              <Skeleton className="h-6 w-32" />
            </CardTitle>
            <Skeleton className="h-4 w-64" />
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4">
              {[1, 2, 3].map((button) => (
                <Skeleton key={button} className="h-10 w-full" />
              ))}
            </div>
            <div className="p-4 bg-green-50 rounded-lg">
              <Skeleton className="h-4 w-full" />
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
