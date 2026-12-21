"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Loader2, LogOut, Settings } from "lucide-react";
import { signOut } from "@/lib/auth/actions";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

export function ParentProfileMenu() {
  const exitChildMode = useChildModeStore((s) => s.exit);
  const [isPending, startTransition] = useTransition();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        render={
          <button
            type="button"
            className="inline-flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-full"
            aria-label="Profil"
          />
        }
      >
        <span className="flex size-[38px] items-center justify-center rounded-full bg-[#4F6844] text-[13px] font-bold text-[#F1EDE4]">
          OT
        </span>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 min-w-44 border-[#D9D0BF] bg-[#FBF9F4] text-[#323330]">
        <DropdownMenuGroup>
          <DropdownMenuItem
            className="min-h-11 cursor-pointer"
            render={<Link href="/parent/settings" />}
            nativeButton={false}
          >
            <Settings />
            Pengaturan
          </DropdownMenuItem>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuGroup>
          <DropdownMenuItem
            variant="destructive"
            className="min-h-11 cursor-pointer"
            disabled={isPending}
            onClick={() => {
              startTransition(() => {
                exitChildMode();
                void signOut();
              });
            }}
          >
            {isPending ? <Loader2 className="animate-spin" /> : <LogOut />}
            {isPending ? "Keluar..." : "Keluar"}
          </DropdownMenuItem>
        </DropdownMenuGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
