import type { Metadata } from "next";
import { RegisterForm } from "@/components/domain/AuthForms";
import { loadPublicCategories } from "@/lib/data";

export const metadata: Metadata = { title: "Регистрация на платформе" };

export default async function RegisterPage() {
  const categories = await loadPublicCategories();
  return <RegisterForm categories={categories} />;
}
