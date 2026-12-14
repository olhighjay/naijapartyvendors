import { RegisterForm } from "@/components/register/RegisterForm";
import { getSettings } from "@/services/settings";
import { listActiveCategories } from "@/services/categories";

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
