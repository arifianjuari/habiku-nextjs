import Link from "next/link";
import { BadgeCheck, Camera, Gift, ListChecks } from "lucide-react";
import { HabikuLogo } from "@/components/shared/habiku-logo";
import { buttonVariants } from "@/components/ui/button";
const steps = [
  {
    icon: ListChecks,
    title: "Orang tua buat misi",
    body: "Judul, energi, dan jadwal — misi yang sama bisa berulang tiap hari.",
  },
  {
    icon: Camera,
    title: "Anak kirim bukti",
    body: "Foto atau catatan dari mode anak; orang tua yang menyetujui atau menolak.",
  },
  {
    icon: Gift,
    title: "Energi mengisi target",
    body: "Poin masuk ke satu atau beberapa hadiah; riwayatnya terbaca untuk anak dan orang tua.",
  },
] as const;

export function HomeLanding() {
  return (
    <div className="flex min-h-full flex-col bg-[radial-gradient(120%_80%_at_50%_-20%,oklch(0.94_0.06_155),oklch(0.99_0.01_155)_45%)]">
      <header className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-4 py-5 sm:px-6">
        <Link
          href="/"
          className="rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
        >
          <HabikuLogo />
        </Link>
        <nav aria-label="Utama" className="flex shrink-0 items-center gap-2">
          <Link href="/login" className={buttonVariants({ variant: "ghost", size: "sm" })}>
            Masuk
          </Link>
          <Link href="/sign-up" className={buttonVariants({ size: "sm" })}>
            Daftar
          </Link>
        </nav>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-14 px-4 pb-16 pt-6 sm:px-6 lg:gap-20 lg:pb-20 lg:pt-10">
        <section className="grid items-center gap-10 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-12">
          <div className="max-w-xl space-y-6">
            <p className="text-sm font-semibold tracking-wide text-primary">Untuk keluarga Indonesia</p>
            <h1 className="font-heading text-4xl font-bold leading-[1.08] tracking-tight text-balance sm:text-5xl">
              Misi harian anak,{" "}
              <span className="text-primary">disetujui orang tua</span>
            </h1>
            <p className="text-lg leading-relaxed text-muted-foreground text-pretty">
              Atur tugas dan energinya, terima bukti dari anak, lalu arahkan poin ke target hadiah.
              Semua lewat browser — cocok dipakai orang tua di HP sambil anak buka mode mereka.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link href="/sign-up" className={buttonVariants({ size: "lg" })}>
                Buat akun keluarga
              </Link>
              <a
                href="#cara-kerja"
                className={buttonVariants({ size: "lg", variant: "outline" })}
              >
                Lihat alurnya
              </a>
            </div>
          </div>

          <div
            aria-hidden
            className="relative mx-auto w-full max-w-md lg:mx-0 lg:max-w-none lg:justify-self-end"
          >
            <div className="rounded-3xl border border-emerald-100/80 bg-card/90 p-5 shadow-[0_24px_60px_-12px_oklch(0.45_0.12_160/0.18)] backdrop-blur-sm sm:p-6">
              <div className="mb-4 flex items-center justify-between gap-2 border-b border-border/80 pb-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Contoh di Habiku
                  </p>
                  <p className="font-heading text-sm font-bold text-foreground">Misi hari ini · Aisyah</p>
                </div>
                <span className="rounded-full bg-secondary px-2.5 py-1 text-xs font-bold tabular-nums text-primary">
                  +12 energi
                </span>
              </div>

              <ul className="space-y-3">
                <li className="flex items-start gap-3 rounded-2xl border border-border/70 bg-muted/40 p-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground">
                    <ListChecks className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Siram tanaman sore</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">Menunggu persetujuan orang tua</p>
                  </div>
                  <BadgeCheck className="size-5 shrink-0 text-muted-foreground/40" />
                </li>
                <li className="flex items-start gap-3 rounded-2xl border border-emerald-200/80 bg-emerald-50/50 p-3">
                  <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white">
                    <Camera className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-foreground">Bukti terkirim</p>
                    <p className="mt-0.5 text-xs text-emerald-800">Orang tua bisa setujui dari antrean</p>
                  </div>
                </li>
              </ul>

              <div className="mt-4 rounded-2xl border border-violet-200/70 bg-violet-50/40 p-3">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Gift className="size-4 text-violet-700" />
                    <p className="text-sm font-semibold text-foreground">Target: Main bareng</p>
                  </div>
                  <p className="text-sm font-bold tabular-nums text-violet-800">48 / 80</p>
                </div>
                <div className="mt-2 h-2 overflow-hidden rounded-full bg-violet-100">
                  <div className="h-full w-[60%] rounded-full bg-violet-600" />
                </div>
              </div>
            </div>
          </div>
        </section>

        <section aria-labelledby="cara-kerja" className="space-y-6">
          <div className="max-w-2xl">
            <h2 id="cara-kerja" className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">
              Alur yang dipakai keluarga
            </h2>
            <p className="mt-2 text-muted-foreground">
              Dari dashboard orang tua sampai anak melihat bar progres hadiah.
            </p>
          </div>
          <ol className="grid gap-4 sm:gap-5 lg:grid-cols-3">
            {steps.map((step, index) => (
              <li
                key={step.title}
                className="flex flex-col gap-3 rounded-2xl border border-border/80 bg-card/80 p-5 sm:p-6"
              >
                <div className="flex items-center gap-3">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <step.icon className="size-5" aria-hidden />
                  </span>
                  <span className="font-heading text-sm font-bold tabular-nums text-muted-foreground">
                    {index + 1}
                  </span>
                </div>
                <h3 className="font-heading text-lg font-semibold leading-snug">{step.title}</h3>
                <p className="text-sm leading-relaxed text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
          <p className="text-sm text-muted-foreground">
            Mode anak terkunci PIN orang tua — anak tidak bisa mengubah misi atau menarik energi
            sendiri.
          </p>
        </section>
      </main>

      <footer className="border-t border-border/70 py-6 text-center text-sm text-muted-foreground">
        © {new Date().getFullYear()} Habiku
      </footer>
    </div>
  );
}