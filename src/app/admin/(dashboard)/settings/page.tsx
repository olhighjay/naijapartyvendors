import { adminUpdateSettingsFormAction } from "@/app/actions/form-wrappers";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { Textarea } from "@/components/ui/Textarea";
import { requirePermission } from "@/lib/auth";
import { getSettings } from "@/services/settings";

export default async function AdminSettingsPage() {
  await requirePermission("settings.manage");
  const settings = await getSettings();

  return (
    <main className="max-w-3xl">
      <h1 className="font-display text-3xl font-semibold">Settings</h1>
      <p className="mt-1 text-muted">Site content — Super Admin only.</p>

      <form
        action={adminUpdateSettingsFormAction}
        className="mt-8 space-y-4 rounded-2xl bg-surface p-5 ring-1 ring-border"
      >
        <div>
          <Label htmlFor="siteName">Site name</Label>
          <Input id="siteName" name="siteName" defaultValue={settings.siteName} />
        </div>
        <div>
          <Label htmlFor="heroTitle">Hero title</Label>
          <Input id="heroTitle" name="heroTitle" defaultValue={settings.heroTitle} />
        </div>
        <div>
          <Label htmlFor="heroSupportingSentence">Hero supporting sentence</Label>
          <Textarea
            id="heroSupportingSentence"
            name="heroSupportingSentence"
            rows={3}
            defaultValue={settings.heroSupportingSentence}
          />
        </div>
        <div>
          <Label htmlFor="aboutText">About text</Label>
          <Textarea
            id="aboutText"
            name="aboutText"
            rows={6}
            defaultValue={settings.aboutText}
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor="contactEmail">Contact email</Label>
            <Input
              id="contactEmail"
              name="contactEmail"
              defaultValue={settings.contactEmail}
            />
          </div>
          <div>
            <Label htmlFor="contactPhone">Contact phone</Label>
            <Input
              id="contactPhone"
              name="contactPhone"
              defaultValue={settings.contactPhone}
            />
          </div>
        </div>
        <div>
          <Label htmlFor="whatsappMessageTemplate">WhatsApp message template</Label>
          <Textarea
            id="whatsappMessageTemplate"
            name="whatsappMessageTemplate"
            rows={3}
            defaultValue={settings.whatsappMessageTemplate}
          />
          <p className="mt-1 text-xs text-muted">
            Use {"{business name}"} as the placeholder.
          </p>
        </div>
        <Button type="submit">Save settings</Button>
      </form>
    </main>
  );
}
