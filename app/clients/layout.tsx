import { AdminLayout } from "@/components/admin-layout"

export default function ClientsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AdminLayout>{children}</AdminLayout>
}
