import { AdminLayout } from "@/components/admin-layout"

export default function AdminLocationsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AdminLayout>{children}</AdminLayout>
}
