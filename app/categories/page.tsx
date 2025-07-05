import type { Metadata } from "next"
import CategoryManagement from "@/components/category-management"

export const metadata: Metadata = {
  title: "Categories | JSO Spa Management",
  description: "Manage treatment and add-on categories",
}

export default function CategoriesPage() {
  return <CategoryManagement />
}
