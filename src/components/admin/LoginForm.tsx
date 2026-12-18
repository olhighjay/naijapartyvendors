"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { login } from "@/app/actions/auth";
import { EyeIcon } from "@/components/icons/EyeIcon";
import { Button } from "@/components/ui/Button";
import { FieldError } from "@/components/ui/FieldError";
import { Input } from "@/components/ui/Input";
import { Label } from "@/components/ui/Label";
import { useToastStore } from "@/stores/toast-store";

export function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const showToast = useToastStore((state) => state.showToast);
  const [error, setError] = useState<string>();
  const [showPassword, setShowPassword] = useState(false);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (searchParams.get("reason") !== "idle") return;
    showToast(
      "You were signed out after 60 minutes of inactivity. Please sign in again.",
      "info",
    );
  }, [searchParams, showToast]);

  return (
    <form
      className="space-y-4"
      onSubmit={(event) => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        const email = String(form.get("email") ?? "");
        const password = String(form.get("password") ?? "");
        startTransition(async () => {
          setError(undefined);
          const result = await login(email, password, searchParams.get("next") ?? undefined);
          if (!result.ok) {
            const message = result.error ?? "Sign-in failed.";
            setError(message);
            showToast(message, "error");
            return;
          }
          showToast("Signed in successfully.", "success");
          router.push(result.data?.redirectTo ?? "/admin");
          router.refresh();
        });
      }}
    >
      <div>
        <Label htmlFor="email">Email</Label>
        <Input id="email" name="email" type="email" required autoComplete="username" />
      </div>
      <div>
        <div className="mb-1.5 flex items-center justify-between gap-2">
          <label
            htmlFor="password"
            className="block text-sm font-semibold text-foreground"
          >
            Password
          </label>
          <Link
            href="/admin/forgot-password"
            className="text-xs font-semibold text-primary hover:underline"
          >
            Forgot password?
          </Link>
        </div>
        <div className="relative">
          <Input
            id="password"
            name="password"
            type={showPassword ? "text" : "password"}
            required
            autoComplete="current-password"
            className="pr-11"
          />
          <button
            type="button"
            className="absolute inset-y-0 right-0 flex items-center px-3 text-muted transition hover:text-foreground"
            onClick={() => setShowPassword((value) => !value)}
            aria-label={showPassword ? "Hide password" : "Show password"}
            aria-pressed={showPassword}
          >
            <EyeIcon open={showPassword} />
          </button>
        </div>
      </div>
      {error ? <FieldError message={error} /> : null}
      <Button type="submit" disabled={pending} className="w-full">
        {pending ? "Signing in…" : "Sign in"}
      </Button>
    </form>
  );
}
