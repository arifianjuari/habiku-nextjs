import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "@/components/auth/login-form";
import { HabikuLogo } from "@/components/shared/habiku-logo";
import { buttonVariants } from "@/components/ui/button";

export const metadata: Metadata = {
  title: "Masuk",
  robots: { index: false },
};

type PageProps = {
  searchParams: Promise<{ next?: string }>;
};

export default async function LoginPage({ searchParams }: PageProps) {
  const { next } = await searchParams;

  return (
    <div className="flex min-h-full flex-col bg-[radial-gradient(120%_80%_at_50%_-20%,oklch(0.94_0.06_155),oklch(0.99_0.01_155)_45%)]">
      <header className="mx-auto flex w-full max-w-5xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link
          href="/"
          aria-label="Habiku, beranda"
          className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <HabikuLogo />
        </Link>
        <Link
          href="/sign-up"
          className={buttonVariants({ variant: "ghost", className: "h-11 px-3" })}
        >
          Daftar
        </Link>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 items-center gap-10 px-4 pb-12 pt-2 sm:px-6 md:grid-cols-[minmax(0,1fr)_minmax(0,26rem)] md:gap-12 md:pb-16">
        <section className="hidden max-w-md md:block">
          <p className="text-sm font-semibold text-primary">Akun orang tua</p>
          <p className="mt-3 font-heading text-3xl font-bold tracking-tight text-balance">
            Masuk untuk meninjau misi dan menyetujui energi.
          </p>
          <ul className="mt-6 space-y-3 text-sm leading-relaxed text-muted-foreground">
            <li>Anak masuk mode mereka dari dashboard orang tua, dengan PIN.</li>
            <li>Bukti misi menunggu di antrean sampai Anda setujui atau tolak.</li>
            <li>Energi yang disetujui masuk ke target hadiah yang sedang aktif.</li>
          </ul>
        </section>

        <LoginForm next={next ?? "/parent"} />
      </main>
    </div>
  );
}
