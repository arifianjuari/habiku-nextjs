import type { Metadata } from "next";
import { KidEmptyState, KidLinkButton } from "@/components/child/ui/kid-ui";

export const metadata: Metadata = {
  title: "Menunggu ortu",
};

export default function ChildSubmittedPage() {
  return (
    <KidEmptyState
      emoji="🚀"
      title="Misi terkirim!"
      className="mt-6 border-solid border-emerald-200 bg-emerald-50"
      action={
        <div className="flex flex-col gap-3">
          <KidLinkButton href="/child/missions" tone="green">
            Lihat misi lain
          </KidLinkButton>
          <KidLinkButton href="/child/home" tone="plain">
            Kembali ke beranda
          </KidLinkButton>
        </div>
      }
    >
      Papa atau Mama akan mengecek misimu. Energinya masuk dompet setelah disetujui.
    </KidEmptyState>
  );
}
