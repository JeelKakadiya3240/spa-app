import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { logout } from '@/app/auth/actions'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar'
import Link from 'next/link'

const getInitials = (name: string | null | undefined) => {
  if (!name) return '?'
  return name.split(' ').map(n => n[0]).join('').toUpperCase()
}

export default async function DashboardPage() {
  const supabase = createClient()

  const { data: { user: authUser } } = await supabase.auth.getUser()

  if (!authUser) {
    // This should not happen if middleware is correct, but it's a safeguard.
    return redirect('/login')
  }

  // Fetch the user profile from your custom table
  const { data: userProfile, error } = await supabase
    .from('user_profiles')
    .select('*')
    .eq('id', authUser.id)
    .single()

  if (error || !userProfile) {
    console.error('Error fetching user profile:', error)
    // If profile is missing, log out the user to clear the session and redirect to login with an error.
    await logout()
    return redirect('/login?error=profile_not_found')
  }

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-8">
      <div className="max-w-4xl mx-auto">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Welcome to your Dashboard</CardTitle>
              <CardDescription>This is your central hub for managing the spa.</CardDescription>
            </div>
            <form action={logout}>
              <Button variant="outline">Sign Out</Button>
            </form>
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-4 mb-6">
              <Avatar>
                <AvatarImage src="/placeholder-user.jpg" alt={userProfile.full_name || 'User avatar'} />
                <AvatarFallback>{getInitials(userProfile.full_name)}</AvatarFallback>
              </Avatar>
              <div>
                <h3 className="text-lg font-semibold">{userProfile.full_name || 'User'}</h3>
                <p className="text-sm text-gray-500">{userProfile.email}</p>
                <p className="text-sm text-gray-500">Role: <span className="font-medium capitalize">{userProfile.role}</span></p>
              </div>
            </div>
            
            <div>
              <h4 className="font-semibold mb-2 text-lg">Quick Actions</h4>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
                <Button asChild><Link href="/admin/locations">Manage Locations</Link></Button>
                <Button asChild><Link href="/appointments">View Appointments</Link></Button>
                <Button asChild><Link href="/clients">Manage Clients</Link></Button>
                <Button asChild><Link href="/admin/treatments">Manage Treatments</Link></Button>
                <Button asChild><Link href="/admin/products">Manage Products</Link></Button>
                <Button asChild><Link href="/reports">View Reports</Link></Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
