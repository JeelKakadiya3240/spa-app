import { AdminLayout } from "@/components/admin-layout"

export default function ProductsLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return <AdminLayout>{children}</AdminLayout>
}
