"use client";

import Link from "next/link";
import { useTransition } from "react";
import { Loader2, LogOut, Settings, User } from "lucide-react";
import { signOut } from "@/lib/auth/actions";
import { useChildModeStore } from "@/lib/stores/child-mode-store";
import { Button } from "@/components/ui/button";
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
          <Button
            variant="ghost"
            size="icon"
            className="size-11 rounded-full"
            aria-label="Profil"
          />
        }
      >
        <User className="size-5" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-44 min-w-44">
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
