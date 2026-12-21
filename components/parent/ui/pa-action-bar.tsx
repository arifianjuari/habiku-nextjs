"use client";

import { useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

import { PA_ACTION_BAR_SLOT_ID } from "@/components/parent/ui/pa-action-bar-slot";

const noopSubscribe = () => () => {};
const getSlot = () => document.getElementById(PA_ACTION_BAR_SLOT_ID);
const getServerSlot = () => null;

/**
 * Bilah aksi utama halaman (mis. "Tambah Misi"). Dirender ke slot tetap di atas
 * navigasi bawah, jadi selalu di dasar layar dan tidak pernah menutupi isi.
 */
export function PaActionBar({ children }: { children: ReactNode }) {
  const slot = useSyncExternalStore(noopSubscribe, getSlot, getServerSlot);
  if (!slot) return null;
  return createPortal(
    <div className="mx-auto flex w-full max-w-[420px] items-center gap-2 px-[14px] py-2">{children}</div>,
    slot,
  );
}
