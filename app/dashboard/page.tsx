import { requireAuth } from "@/lib/server-auth"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import Link from "next/link"

export default async function DashboardPage() {
  const user = await requireAuth()

  // Redirect based on role
  if (user.role === "admin") {
    redirect("/dashboard/admin")
  } else if (user.role === "manager") {
    redirect("/dashboard/manager")
  } else if (user.role === "staff") {
    redirect("/dashboard/staff")
  }

  // Fallback for unknown roles
  return (
    <div className="container mx-auto py-8">
      <Card>
        <CardHeader>
          <CardTitle>Welcome, {user.full_name}</CardTitle>
          <CardDescription>Your role: {user.role}</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="mb-4">Your account role is not recognized. Please contact an administrator.</p>
          <div className="flex gap-4">
            <Button asChild>
              <Link href="/login">Back to Login</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
