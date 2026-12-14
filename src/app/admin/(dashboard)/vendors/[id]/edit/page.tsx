/**
 * Admin vendor edit form (fields, media uploads, verification timestamps).
 * Shop-style read view lives at `/admin/vendors/[id]`.
 */
import { notFound } from "next/navigation";
import { VendorDescriptionField } from "@/components/admin/VendorDescriptionField";
import { VendorEditMediaFields } from "@/components/admin/VendorEditMediaFields";
import { VendorVideoUploadFields } from "@/components/admin/VendorVideoUploadFields";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Select } from "@/components/ui/Select";
import { Textarea } from "@/components/ui/Textarea";
import { LocationFields } from "@/components/vendors/LocationFields";
import { listAllCategories } from "@/services/categories";
import { getVendorById } from "@/services/vendors";
import { adminUpdateVendorFormAction } from "@/app/actions/form-wrappers";

type PageProps = {
  params: Promise<{ id: string }>;
};

export default async function AdminVendorEditPage({ params }: PageProps) {
  const { id } = await params;
  const [vendor, categories] = await Promise.all([
    getVendorById(id),
    listAllCategories(),
  ]);
  if (!vendor) notFound();

  return (
    <main className="max-w-3xl [overflow-anchor:none]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="mt-2 font-display text-3xl font-semibold">
            Edit {vendor.businessName}
          </h1>
          <div className="mt-2">
            <Badge status={vendor.status} vendor={vendor} />
          </div>
          <p className="mt-3 text-sm text-muted">
            Email:{" "}
            {vendor.emailVerifiedAt
              ? `verified ${vendor.emailVerifiedAt.toLocaleString("en-GB")}`
              : "not verified"}
            {" · "}
            WhatsApp:{" "}
            {vendor.whatsappVerifiedAt
              ? `verified ${vendor.whatsappVerifiedAt.toLocaleString("en-GB")}`
              : "not verified"}
          </p>
        </div>
      </div>

      {vendor.rejectionReason ? (
        <p className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-800">
          Rejection reason: {vendor.rejectionReason}
        </p>
      ) : null}

      <form
        action={adminUpdateVendorFormAction}
        className="mt-8 space-y-4 rounded-2xl bg-surface p-5 ring-1 ring-border"
      >
        <input type="hidden" name="id" value={vendor.id} />
        <div>
          <Label htmlFor="businessName">Business name</Label>
          <Input
            id="businessName"
            name="businessName"
            defaultValue={vendor.businessName}
            required
          />
        </div>
        <div>
          <Label htmlFor="slug">Public slug</Label>
          <Input id="slug" name="slug" defaultValue={vendor.slug} required />
        </div>
        <div>
          <Label htmlFor="description">Description</Label>
          <VendorDescriptionField
            id="description"
            name="description"
            defaultValue={vendor.description}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="categoryId">Category</Label>
            <Select id="categoryId" name="categoryId" defaultValue={vendor.categoryId}>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="whatsappNumber">WhatsApp</Label>
            <Input
              id="whatsappNumber"
              name="whatsappNumber"
              defaultValue={vendor.whatsappNumber}
              required
            />
          </div>
        </div>
        <LocationFields
          defaults={{
            state: vendor.state,
            lga: vendor.lga,
            city: vendor.city,
            address: vendor.address ?? "",
            latitude:
              vendor.latitude != null ? String(vendor.latitude) : "",
            longitude:
              vendor.longitude != null ? String(vendor.longitude) : "",
          }}
        />
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="email">Email (admin only)</Label>
            <Input id="email" name="email" defaultValue={vendor.email ?? ""} />
          </div>
          <div>
            <Label htmlFor="priceNote">Starting-price note</Label>
            <Input id="priceNote" name="priceNote" defaultValue={vendor.priceNote ?? ""} />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="minPrice">Min price (₦)</Label>
            <Input
              id="minPrice"
              name="minPrice"
              type="number"
              min={0}
              defaultValue={vendor.minPrice ?? ""}
            />
          </div>
          <div>
            <Label htmlFor="maxPrice">Max price (₦)</Label>
            <Input
              id="maxPrice"
              name="maxPrice"
              type="number"
              min={0}
              defaultValue={vendor.maxPrice ?? ""}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="services">Services (comma-separated)</Label>
          <Textarea
            id="services"
            name="services"
            rows={2}
            defaultValue={vendor.services.join(", ")}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="instagram">Instagram</Label>
            <Input id="instagram" name="instagram" defaultValue={vendor.instagram ?? ""} />
          </div>
          <div>
            <Label htmlFor="website">Website</Label>
            <Input id="website" name="website" defaultValue={vendor.website ?? ""} />
          </div>
        </div>
        <VendorEditMediaFields
          vendorId={vendor.id}
          businessName={vendor.businessName}
          logoPath={vendor.logoPath}
          images={vendor.images.map((image) => ({
            id: image.id,
            storagePath: image.storagePath,
            altText: image.altText,
          }))}
        />
        <VendorVideoUploadFields
          existingVideos={vendor.videos.map((video) => ({
            id: video.id,
            storagePath: video.storagePath,
            durationSeconds: video.durationSeconds,
          }))}
        />
        <Button type="submit">Save changes</Button>
      </form>
    </main>
  );
}
