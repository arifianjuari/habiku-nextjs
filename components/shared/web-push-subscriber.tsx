"use client";

import { useState, useEffect, useTransition } from "react";
import { toast } from "sonner";
import { Bell, BellOff, CheckCircle, AlertCircle } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { savePushSubscriptionAction } from "@/app/parent/settings/engagement/actions";

function urlBase64ToUint8Array(base64String: string) {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export function WebPushSubscriber() {
  const [permission, setPermission] = useState<NotificationPermission>("default");
  const [isSupported, setIsSupported] = useState(false);
  const [isPending, startTransition] = useTransition();

  useEffect(() => {
    if (typeof window !== "undefined" && "serviceWorker" in navigator && "PushManager" in window) {
      setIsSupported(true);
      setPermission(Notification.permission);
    }
  }, []);

  const handleSubscribe = () => {
    if (!isSupported) {
      toast.error("Browser Anda tidak mendukung notifikasi push.");
      return;
    }

    startTransition(async () => {
      try {
        const permissionResult = await Notification.requestPermission();
        setPermission(permissionResult);

        if (permissionResult !== "granted") {
          toast.error("Izin notifikasi ditolak.");
          return;
        }

        const vapidPublicKey = process.env.NEXT_PUBLIC_WEB_PUSH_VAPID_PUBLIC_KEY;
        if (!vapidPublicKey) {
          toast.error(
            "VAPID belum dikonfigurasi di server. Hubungi ortu utama untuk mengatur env Vercel.",
          );
          return;
        }

        const registration = await navigator.serviceWorker.ready;
        const subscription = await registration.pushManager.subscribe({
          userVisibleOnly: true,
          applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
        });

        const res = await savePushSubscriptionAction(JSON.stringify(subscription));

        if (res?.error) {
          toast.error(res.error);
        } else {
          toast.success("Notifikasi Web Push berhasil diaktifkan! 🔔");
        }
      } catch (err) {
        console.error("Web push subscription error:", err);
        toast.error("Gagal mengaktifkan notifikasi push browser.");
      }
    });
  };

  if (!isSupported) {
    return (
      <Card className="ring-0 border border-dashed border-border rounded-xl bg-muted/50">
        <CardContent className="p-4 flex items-center gap-3">
          <AlertCircle className="h-5 w-5 text-muted-foreground shrink-0" />
          <p className="text-[11px] text-muted-foreground leading-relaxed">
            Browser ini tidak mendukung notifikasi Web Push. Silakan gunakan Chrome, Edge, atau Safari versi terbaru.
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card
      className={`border rounded-xl overflow-hidden ${
        permission === "granted"
          ? "border-emerald-100 bg-emerald-50/10"
          : "border-border bg-primary/5"
      }`}
    >
      <CardContent className="p-4 space-y-3.5">
        <div className="flex gap-3 items-start">
          <div
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl  ${
              permission === "granted"
                ? "bg-emerald-50 text-emerald-700"
                : "bg-primary/5 text-primary"
            }`}
          >
            {permission === "granted" ? (
              <Bell className="h-5 w-5" />
            ) : (
              <BellOff className="h-5 w-5" />
            )}
          </div>
          <div className="space-y-0.5">
            <h4 className="text-xs font-semibold text-foreground leading-none">
              {permission === "granted" ? "Notifikasi PWA Aktif" : "Aktifkan Notifikasi Web"}
            </h4>
            <p className="text-[11px] text-muted-foreground leading-relaxed font-semibold">
              {permission === "granted"
                ? "Anda akan mendapat pemberitahuan saat anak menyerahkan misi untuk ditinjau."
                : "Izinkan notifikasi agar tidak melewatkan antrean review misi."}
            </p>
          </div>
        </div>

        {permission !== "granted" ? (
          <Button
            onClick={handleSubscribe}
            disabled={isPending}
            className="w-full bg-primary hover:bg-primary/90 text-primary-foreground font-semibold h-11 rounded-lg text-sm cursor-pointer"
          >
            {isPending ? "Mengaktifkan..." : "Izinkan Notifikasi 🔔"}
          </Button>
        ) : (
          <div className="flex items-center justify-center gap-1.5 rounded-xl border border-emerald-100 bg-emerald-50/30 p-2 text-[11px] text-emerald-800 font-semibold text-center">
            <CheckCircle className="h-4 w-4 text-emerald-600 shrink-0" />
            <span>Siap menerima notifikasi misi pending</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
