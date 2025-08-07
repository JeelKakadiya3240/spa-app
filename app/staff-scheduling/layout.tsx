import { AdminLayout } from "@/components/admin-layout"

export default function StaffSchedulingLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AdminLayout>{children}</AdminLayout>
}
