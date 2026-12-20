"use client";

import { useActionState, useState } from "react";
import Link from "next/link";
import { Eye, EyeOff } from "lucide-react";
import { signInWithEmail } from "@/lib/auth/actions";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

type LoginFormProps = {
  next?: string;
};

export function LoginForm({ next = "/parent" }: LoginFormProps) {
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [state, formAction, pending] = useActionState(
    async (_prev: { error?: string } | null, formData: FormData) => {
      return (await signInWithEmail(formData)) ?? null;
    },
    null,
  );

  const hasError = Boolean(state?.error);

  return (
    <div className="mx-auto w-full max-w-md rounded-2xl border border-border/80 bg-card p-5 shadow-[0_18px_40px_-24px_oklch(0.45_0.12_160/0.35)] sm:p-6 md:mx-0 md:max-w-none">
      <h1 className="font-heading text-2xl font-bold tracking-tight">Masuk</h1>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
        Pakai email orang tua yang dipakai saat daftar. Mode anak dibuka setelah
        masuk, dengan PIN.
      </p>

      <form action={formAction} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next} />

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            inputMode="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            aria-invalid={hasError || undefined}
            className="h-11 px-3 text-base"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Kata sandi</Label>
          <div className="relative">
            <Input
              id="password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-invalid={hasError || undefined}
              className="h-11 px-3 pr-12 text-base"
            />
            <button
              type="button"
              className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-r-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-2 focus-visible:ring-ring"
              onClick={() => setShowPassword((open) => !open)}
              aria-pressed={showPassword}
              aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden />
              ) : (
                <Eye className="size-4" aria-hidden />
              )}
            </button>
          </div>
        </div>

        {state?.error ? (
          <p className="text-sm text-destructive" role="alert">
            {state.error}
          </p>
        ) : null}

        <Button type="submit" className="h-11 w-full text-base" disabled={pending}>
          {pending ? "Memeriksa akun..." : "Masuk"}
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Belum punya akun?{" "}
          <Link
            href="/sign-up"
            className="inline-flex min-h-11 items-center font-medium text-primary underline-offset-4 hover:underline"
          >
            Daftar
          </Link>
        </p>
      </form>
    </div>
  );
}
