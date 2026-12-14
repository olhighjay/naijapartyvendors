"use client";

import { useActionState, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { registerVendor } from "@/app/actions/register";
import type { ActionResult } from "@/utils/action-result";
import type { RegisterData } from "@/app/actions/register";
import { VendorVideoUploadFields } from "@/components/admin/VendorVideoUploadFields";
import { RegisterBrandMark } from "@/components/register/RegisterBrandMark";
import { RegisterProgress } from "@/components/register/RegisterProgress";
import { FieldError } from "@/components/ui/FieldError";
import { RichTextEditor } from "@/components/ui/RichTextEditor";
import { LocationFields } from "@/components/vendors/LocationFields";
import type { RegisterCategoryOption, RegisterDraft } from "@/types/register-form";
import { stripHtml } from "@/utils/html";
import { MAX_VENDOR_IMAGES } from "@/utils/media";
import { isValidLga } from "@/utils/nigeria";
import { toWhatsappLocal } from "@/utils/phone";
import {
  emptyRegisterDraft,
  isValidEmail,
  registerFieldClass,
} from "@/utils/register-form";
import { useToastStore } from "@/stores/toast-store";

export function RegisterForm({
  categories,
  siteName,
}: {
  categories: RegisterCategoryOption[];
  siteName: string;
}) {
  const showToast = useToastStore((state) => state.showToast);
  const [step, setStep] = useState<1 | 2>(1);
  const [draft, setDraft] = useState<RegisterDraft>(emptyRegisterDraft);
  const [stepErrors, setStepErrors] = useState<Partial<Record<keyof RegisterDraft, string>>>({});
  const [previews, setPreviews] = useState<string[]>([]);
  const [files, setFiles] = useState<File[]>([]);
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [clientErrors, setClientErrors] = useState<Record<string, string>>({});
  const fileInputRef = useRef<HTMLInputElement>(null);
  const logoInputRef = useRef<HTMLInputElement>(null);

  const [state, action, pending] = useActionState<
    ActionResult<RegisterData> | null,
    FormData
  >(registerVendor, null);

  useEffect(() => {
    return () => {
      for (const url of previews) URL.revokeObjectURL(url);
    };
  }, [previews]);

  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  useEffect(() => {
    if (!state) return;
    if (state.ok) {
      showToast("Registration received. Check your email to verify.", "success");
      return;
    }
    if (state.error) showToast(state.error, "error");
  }, [state, showToast]);

  const slots = useMemo(
    () => Array.from({ length: MAX_VENDOR_IMAGES }, (_, i) => previews[i] ?? null),
    [previews],
  );

  function update<K extends keyof RegisterDraft>(key: K, value: RegisterDraft[K]) {
    setDraft((prev) => ({ ...prev, [key]: value }));
  }

  function validateStep1() {
    const next: Partial<Record<keyof RegisterDraft, string>> = {};
    if (!draft.contactName.trim()) next.contactName = "Full name is required.";
    if (!draft.businessName.trim()) next.businessName = "Business name is required.";
    if (!draft.email.trim()) next.email = "Business email is required.";
    else if (!isValidEmail(draft.email)) next.email = "Enter a valid email address.";
    if (!draft.state.trim()) next.state = "Choose a state.";
    if (!draft.lga.trim()) next.lga = "Choose an LGA.";
    else if (draft.state && !isValidLga(draft.state, draft.lga)) {
      next.lga = "Choose a valid LGA for the selected state.";
    }
    if (!draft.address.trim()) next.address = "Street address is required.";
    if (!stripHtml(draft.description)) next.description = "Description is required.";
    setStepErrors(next);
    return Object.keys(next).length === 0;
  }

  function validateStep2() {
    const next: Record<string, string> = {};
    if (!draft.minPrice.trim()) next.minPrice = "Minimum service price is required.";
    else if (Number.isNaN(Number(draft.minPrice)) || Number(draft.minPrice) < 0) {
      next.minPrice = "Enter a valid minimum price.";
    }
    if (
      draft.maxPrice.trim() &&
      !Number.isNaN(Number(draft.minPrice)) &&
      !Number.isNaN(Number(draft.maxPrice)) &&
      Number(draft.maxPrice) < Number(draft.minPrice)
    ) {
      next.maxPrice = "Maximum price must be at least the minimum price.";
    }
    if (!draft.whatsappLocal.trim()) {
      next.whatsappNumber = "WhatsApp number is required.";
    } else if (draft.whatsappLocal.replace(/\D/g, "").length !== 10) {
      next.whatsappNumber = "Enter the 10 digits after 234.";
    }
    if (!draft.categoryId.trim()) next.categoryId = "Choose a service category.";
    if (!logoFile) next.logo = "Business logo is required.";
    if (files.length === 0) next.photos = "Upload at least one service image.";
    if (!consent) next.consent = "Please agree to the Terms of Use to continue.";
    setClientErrors(next);
    return Object.keys(next).length === 0;
  }

  function clearClientError(key: string) {
    setClientErrors((prev) => {
      if (!prev[key]) return prev;
      const { [key]: _, ...rest } = prev;
      return rest;
    });
  }

  function onPickFiles(list: FileList | null) {
    if (!list) return;
    const incoming = Array.from(list).filter((f) => f.size > 0);
    const merged = [...files, ...incoming].slice(0, MAX_VENDOR_IMAGES);
    setFiles(merged);
    setPreviews(merged.map((f) => URL.createObjectURL(f)));
  }

  function removeFile(index: number) {
    const nextFiles = files.filter((_, i) => i !== index);
    setFiles(nextFiles);
    setPreviews(nextFiles.map((f) => URL.createObjectURL(f)));
  }

  function onPickLogo(list: FileList | null) {
    const file = list?.[0];
    if (!file || file.size <= 0) return;
    setLogoFile(file);
    setLogoPreview(URL.createObjectURL(file));
  }

  function removeLogo() {
    setLogoFile(null);
    setLogoPreview(null);
    if (logoInputRef.current) logoInputRef.current.value = "";
    clearClientError("logo");
  }

  if (state?.ok) {
    return (
      <div className="mx-auto flex min-h-screen max-w-lg flex-col justify-center px-6 py-16">
        <RegisterBrandMark siteName={siteName} />
        <h1 className="mt-10 font-display text-3xl font-semibold text-foreground">
          Verify your email
        </h1>
        <p className="mt-3 text-muted">
          We sent a verification link to your email. It expires in 24 hours.
          After you confirm your email, we will automatically send a WhatsApp
          verification link. Once both are confirmed, your business will be
          under review.
        </p>
        <p className="mt-5 text-sm text-foreground/90">
          Email link:{" "}
          {state.data?.emailVerifySent
            ? "sent — check your inbox"
            : "could not be sent automatically"}
        </p>
        {state.data?.verifyErrors?.length ? (
          <p className="mt-3 text-sm text-amber-800">{state.data.verifyErrors.join(" ")}</p>
        ) : null}
        {state.data?.photoErrors?.length ? (
          <p className="mt-3 text-sm text-amber-800">{state.data.photoErrors.join(" ")}</p>
        ) : null}
        <Link
          href="/"
          className="mt-8 inline-flex h-12 items-center justify-center rounded-full bg-primary px-6 font-medium text-primary-foreground"
        >
          Back to home
        </Link>
      </div>
    );
  }

  const values = state?.data?.values;
  const fieldErrors = { ...(state?.fieldErrors ?? {}), ...clientErrors };

  return (
    <div className="min-h-screen lg:pl-[min(42vw,520px)]">
      <aside className="relative hidden lg:fixed lg:inset-y-0 lg:left-0 lg:flex lg:w-[min(42vw,520px)] lg:flex-col">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/register_bkg.png"
          alt=""
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="relative mt-auto">
          <div className="rounded-2xl bg-gradient-to-t from-[#1d8a4f]/95 via-[#22a35a]/75 to-[#22a35a]/35 px-[20px] py-[50px] backdrop-blur-[2px]">
            <p className="text-[16px] leading-relaxed text-white">
              Your business deserves to be discovered by the people who need your
              services. Showcase your work, reach new customers and create more
              opportunities to grow your business.
            </p>
          </div>
        </div>
      </aside>

      <div className="flex min-h-screen flex-col overflow-y-auto px-5 py-8 sm:px-10 lg:px-14 lg:py-10">
        <div className="mx-auto w-full max-w-xl flex-1 pb-10">
          <RegisterBrandMark siteName={siteName} />
          <RegisterProgress step={step} />

          <h1 className="mt-8 font-display text-3xl font-semibold tracking-tight text-foreground sm:text-4xl">
            List your business
          </h1>
          <p className="mt-2 text-muted">Share your details to start a vendor listing.</p>

          {step === 1 ? (
            <div className="mt-8 space-y-5">
              <div>
                <label htmlFor="contactName" className="mb-1.5 block text-sm font-semibold">
                  Full Name
                </label>
                <input
                  id="contactName"
                  className={registerFieldClass(Boolean(stepErrors.contactName))}
                  placeholder="Enter full name"
                  value={draft.contactName}
                  onChange={(e) => update("contactName", e.target.value)}
                  required
                />
                <FieldError message={stepErrors.contactName} />
              </div>
              <div>
                <label htmlFor="businessName" className="mb-1.5 block text-sm font-semibold">
                  Business Name
                </label>
                <input
                  id="businessName"
                  className={registerFieldClass(Boolean(stepErrors.businessName))}
                  placeholder="Enter business name"
                  value={draft.businessName}
                  onChange={(e) => update("businessName", e.target.value)}
                  required
                />
                <FieldError message={stepErrors.businessName} />
              </div>
              <div>
                <label htmlFor="email" className="mb-1.5 block text-sm font-semibold">
                  Business Email
                </label>
                <input
                  id="email"
                  type="email"
                  className={registerFieldClass(Boolean(stepErrors.email))}
                  placeholder="Enter business email"
                  value={draft.email}
                  onChange={(e) => update("email", e.target.value)}
                  required
                />
                <FieldError message={stepErrors.email} />
              </div>
              <LocationFields
                includeNames={false}
                values={{
                  state: draft.state,
                  lga: draft.lga,
                  city: draft.city,
                  address: draft.address,
                  latitude: draft.latitude,
                  longitude: draft.longitude,
                }}
                onChange={(patch) => setDraft((prev) => ({ ...prev, ...patch }))}
                errors={{
                  state: stepErrors.state,
                  lga: stepErrors.lga,
                  city: stepErrors.city,
                  address: stepErrors.address,
                }}
              />
              <div>
                <label htmlFor="description-editor" className="mb-1.5 block text-sm font-semibold">
                  Business Description
                </label>
                <RichTextEditor
                  id="description-editor"
                  value={draft.description}
                  onChange={(html) => update("description", html)}
                  invalid={Boolean(stepErrors.description)}
                />
                <FieldError message={stepErrors.description} />
              </div>
              <button
                type="button"
                className="mt-4 flex h-12 w-full items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary/90"
                onClick={() => {
                  if (validateStep1()) setStep(2);
                }}
              >
                Continue
              </button>
            </div>
          ) : (
            <form
              noValidate
              onSubmit={(e) => {
                if (!validateStep2()) e.preventDefault();
              }}
              action={(formData) => {
                for (const file of files) formData.append("photos", file);
                if (logoFile) formData.set("logo", logoFile);
                if (consent) formData.set("consent", "on");
                else formData.delete("consent");
                action(formData);
              }}
              className="mt-8 space-y-5"
            >
              <input type="hidden" name="contactName" value={draft.contactName} />
              <input type="hidden" name="businessName" value={draft.businessName} />
              <input type="hidden" name="email" value={draft.email} />
              <input type="hidden" name="state" value={draft.state} />
              <input type="hidden" name="lga" value={draft.lga} />
              <input type="hidden" name="city" value={draft.city} />
              <input type="hidden" name="address" value={draft.address} />
              <input type="hidden" name="latitude" value={draft.latitude} />
              <input type="hidden" name="longitude" value={draft.longitude} />
              <input type="hidden" name="description" value={draft.description} />

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="minPrice" className="mb-1.5 block text-sm font-semibold">
                    Min Service Price (₦)
                  </label>
                  <input
                    id="minPrice"
                    name="minPrice"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    className={registerFieldClass(Boolean(fieldErrors.minPrice))}
                    aria-invalid={Boolean(fieldErrors.minPrice) || undefined}
                    placeholder="e.g. 50000"
                    value={draft.minPrice || values?.minPrice || ""}
                    onChange={(e) => {
                      update("minPrice", e.target.value);
                      clearClientError("minPrice");
                    }}
                  />
                  <FieldError message={fieldErrors.minPrice} />
                </div>
                <div>
                  <label htmlFor="maxPrice" className="mb-1.5 block text-sm font-semibold">
                    Max Service Price (₦){" "}
                    <span className="font-normal text-muted">(optional)</span>
                  </label>
                  <input
                    id="maxPrice"
                    name="maxPrice"
                    type="number"
                    min={0}
                    step={1}
                    inputMode="numeric"
                    className={registerFieldClass(Boolean(fieldErrors.maxPrice))}
                    aria-invalid={Boolean(fieldErrors.maxPrice) || undefined}
                    placeholder="e.g. 150000"
                    value={draft.maxPrice || values?.maxPrice || ""}
                    onChange={(e) => {
                      update("maxPrice", e.target.value);
                      clearClientError("maxPrice");
                    }}
                  />
                  <FieldError message={fieldErrors.maxPrice} />
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="whatsappLocal" className="mb-1.5 block text-sm font-semibold">
                    WhatsApp Number
                  </label>
                  <div
                    className={`${registerFieldClass(Boolean(fieldErrors.whatsappNumber))} flex items-stretch overflow-hidden p-0`}
                    aria-invalid={Boolean(fieldErrors.whatsappNumber) || undefined}
                  >
                    <span
                      className="flex items-center border-r border-border bg-admin-bg px-3 text-sm font-medium text-muted select-none"
                      aria-hidden="true"
                    >
                      234
                    </span>
                    <input
                      id="whatsappLocal"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel-national"
                      className="min-w-0 flex-1 border-0 bg-transparent px-3 py-2.5 text-sm outline-none"
                      placeholder="8031234567"
                      maxLength={10}
                      value={
                        draft.whatsappLocal ||
                        (values?.whatsappNumber ? toWhatsappLocal(values.whatsappNumber) : "")
                      }
                      onChange={(e) => {
                        update("whatsappLocal", toWhatsappLocal(e.target.value));
                        clearClientError("whatsappNumber");
                      }}
                    />
                  </div>
                  <input
                    type="hidden"
                    name="whatsappNumber"
                    value={`234${draft.whatsappLocal || (values?.whatsappNumber ? toWhatsappLocal(values.whatsappNumber) : "")}`}
                  />
                  <FieldError message={fieldErrors.whatsappNumber} />
                </div>
                <div>
                  <label htmlFor="categoryId" className="mb-1.5 block text-sm font-semibold">
                    Service Category
                  </label>
                  <select
                    id="categoryId"
                    name="categoryId"
                    className={registerFieldClass(Boolean(fieldErrors.categoryId))}
                    aria-invalid={Boolean(fieldErrors.categoryId) || undefined}
                    value={draft.categoryId || values?.categoryId || ""}
                    onChange={(e) => {
                      update("categoryId", e.target.value);
                      clearClientError("categoryId");
                    }}
                  >
                    <option value="" disabled>
                      click here to select
                    </option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  <FieldError message={fieldErrors.categoryId} />
                </div>
              </div>

              <div>
                <label htmlFor="logo" className="mb-1.5 block text-sm font-semibold">
                  Business Logo
                </label>
                <button
                  type="button"
                  className={`${registerFieldClass(Boolean(fieldErrors.logo))} flex items-center justify-between text-left text-muted`}
                  aria-invalid={Boolean(fieldErrors.logo) || undefined}
                  onClick={() => logoInputRef.current?.click()}
                >
                  <span>
                    {logoFile ? logoFile.name : "click here to upload logo"}
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 shrink-0 text-muted"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M12 16V4m0 0 4 4m-4-4-4 4" />
                    <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                  </svg>
                </button>
                <input
                  ref={logoInputRef}
                  id="logo"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  className="sr-only"
                  onChange={(e) => {
                    onPickLogo(e.target.files);
                    clearClientError("logo");
                  }}
                />
                <FieldError message={fieldErrors.logo} />
                {logoPreview ? (
                  <div className="relative mt-3 h-20 w-20 overflow-hidden rounded-md ring-1 ring-border">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={logoPreview} alt="" className="h-full w-full object-cover" />
                    <button
                      type="button"
                      className="absolute right-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white"
                      onClick={removeLogo}
                      aria-label="Remove logo"
                    >
                      ×
                    </button>
                  </div>
                ) : null}
              </div>

              <div>
                <label htmlFor="photos" className="mb-1.5 block text-sm font-semibold">
                  Service Images
                </label>
                <button
                  type="button"
                  className={`${registerFieldClass(Boolean(fieldErrors.photos))} flex items-center justify-between text-left text-muted`}
                  aria-invalid={Boolean(fieldErrors.photos) || undefined}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <span>
                    {files.length > 0
                      ? `${files.length} image${files.length === 1 ? "" : "s"} selected`
                      : "click here to upload service images"}
                  </span>
                  <svg
                    viewBox="0 0 24 24"
                    className="h-5 w-5 shrink-0 text-muted"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.8"
                    aria-hidden="true"
                  >
                    <path d="M12 16V4m0 0 4 4m-4-4-4 4" />
                    <path d="M4 16v2a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-2" />
                  </svg>
                </button>
                <input
                  ref={fileInputRef}
                  id="photos"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  className="sr-only"
                  onChange={(e) => {
                    onPickFiles(e.target.files);
                    clearClientError("photos");
                  }}
                />
                <FieldError message={fieldErrors.photos} />
                <p className="mt-2 text-sm text-muted">
                  Upload up to {MAX_VENDOR_IMAGES} images
                </p>
                <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-5">
                  {slots.map((src, index) => (
                    <div
                      key={`slot-${index}`}
                      className="relative aspect-square overflow-hidden rounded-md bg-[repeating-conic-gradient(#e8e8e8_0%_25%,#f5f5f5_0%_50%)] bg-[length:12px_12px] ring-1 ring-border"
                    >
                      {src ? (
                        <>
                          {/* eslint-disable-next-line @next/next/no-img-element */}
                          <img
                            src={src}
                            alt=""
                            className="h-full w-full object-cover"
                          />
                          <button
                            type="button"
                            className="absolute right-1 top-1 rounded bg-black/60 px-1.5 text-xs text-white"
                            onClick={() => removeFile(index)}
                            aria-label="Remove image"
                          >
                            ×
                          </button>
                        </>
                      ) : null}
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <VendorVideoUploadFields />
                <FieldError message={fieldErrors.videos} />
              </div>

              <div>
                <label className="flex items-start gap-2.5 text-sm text-foreground/85">
                  <input
                    type="checkbox"
                    name="consent"
                    value="on"
                    checked={consent}
                    onChange={(e) => {
                      setConsent(e.target.checked);
                      clearClientError("consent");
                    }}
                    className="checkbox-primary"
                    aria-invalid={Boolean(fieldErrors.consent) || undefined}
                  />
                  <span>
                    I confirm these details are accurate and that I am authorised to list this
                    business. I agree to the{" "}
                    <Link
                      href="/terms"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-primary underline underline-offset-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      Terms of Use
                    </Link>{" "}
                    and understand the listing may be published after review.
                  </span>
                </label>
                <FieldError message={fieldErrors.consent} />
              </div>

              {state?.error && !Object.keys(clientErrors).length ? (
                <p className="text-sm text-red-700">{state.error}</p>
              ) : null}

              <div className="flex flex-col gap-3 pt-2 sm:flex-row">
                <button
                  type="button"
                  className="flex h-12 flex-1 items-center justify-center rounded-full border border-border text-sm font-semibold text-foreground transition hover:bg-admin-bg"
                  onClick={() => setStep(1)}
                  disabled={pending}
                >
                  Back
                </button>
                <button
                  type="submit"
                  disabled={pending}
                  className="flex h-12 flex-[1.4] items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground transition hover:bg-primary/90 disabled:opacity-60"
                >
                  {pending ? "Submitting…" : "List your business"}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
