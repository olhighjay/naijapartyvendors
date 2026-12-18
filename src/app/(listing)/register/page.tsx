import type { Metadata } from "next";
import { RegisterForm } from "@/components/register/RegisterForm";
import { getSettings } from "@/services/settings";
import { listActiveCategories } from "@/services/categories";

export const metadata: Metadata = {
  title: "List your business",
  description:
    "Register your event or party business on Naija Party Vendors for review.",
  alternates: { canonical: "/register" },
};

export default async function RegisterPage() {
  const [categories, settings] = await Promise.all([
    listActiveCategories(),
    getSettings(),
  ]);

  return (
    <RegisterForm
      siteName={settings.siteName}
      categories={categories.map((c) => ({ id: c.id, name: c.name }))}
    />
  );
}
