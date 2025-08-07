import { AdminLayout } from '@/components/admin-layout'

export default function TestCompleteBookingLayoutWrapper({
  children,
}: {
  children: React.ReactNode
}) {
  return <AdminLayout>{children}</AdminLayout>
}
