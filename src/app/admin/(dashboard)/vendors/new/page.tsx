import Link from "next/link";
import { adminCreateVendorFormAction } from "@/app/actions/form-wrappers";
import { VendorDescriptionField } from "@/components/admin/VendorDescriptionField";
import { VendorVideoUploadFields } from "@/components/admin/VendorVideoUploadFields";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { LocationFields } from "@/components/vendors/LocationFields";
import { requirePermission } from "@/lib/auth";
import { listAllCategories } from "@/services/categories";

export default async function AdminNewVendorPage() {
  await requirePermission("vendors.write");
  const categories = await listAllCategories();

  return (
    <main className="max-w-3xl">
      <Link href="/admin/vendors" className="text-sm text-primary underline">
        Back to vendors
      </Link>
      <h1 className="mt-2 font-display text-3xl font-semibold">Add vendor</h1>
      <form action={adminCreateVendorFormAction} className="mt-8 space-y-4 rounded-2xl bg-surface p-5 ring-1 ring-border">
        <div>
          <Label htmlFor="businessName">Business name</Label>
          <Input id="businessName" name="businessName" required />
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <VendorDescriptionField id="description" name="description" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="categoryId">Category</Label>
            <Select id="categoryId" name="categoryId" required defaultValue="">
              <option value="" disabled>
                Select
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="whatsappNumber">WhatsApp</Label>
            <Input id="whatsappNumber" name="whatsappNumber" required />
          </div>
        </div>
        <LocationFields />
        <div>
          <Label htmlFor="email">Email (optional)</Label>
          <Input id="email" name="email" type="email" />
        </div>
        <div>
          <Label htmlFor="priceNote">Starting-price note</Label>
          <Input id="priceNote" name="priceNote" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="minPrice">Min price (₦)</Label>
            <Input id="minPrice" name="minPrice" type="number" min={0} />
          </div>
          <div>
            <Label htmlFor="maxPrice">Max price (₦)</Label>
            <Input id="maxPrice" name="maxPrice" type="number" min={0} />
          </div>
        </div>
        <div>
          <Label htmlFor="services">Services (comma-separated)</Label>
          <Textarea id="services" name="services" rows={2} />
        </div>
        <div>
          <Label htmlFor="logo">Business logo</Label>
          <Input id="logo" name="logo" type="file" accept="image/jpeg,image/png,image/webp" />
        </div>
        <div>
          <Label htmlFor="photos">Service images</Label>
          <Input id="photos" name="photos" type="file" accept="image/jpeg,image/png,image/webp" multiple />
        </div>
        <VendorVideoUploadFields />
        <label className="flex items-center gap-2 text-sm">
          <input type="checkbox" name="approveNow" />
          Approve and publish immediately
        </label>
        <Button type="submit">Create vendor</Button>
      </form>
    </main>
  );
}
