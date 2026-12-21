"use client";

import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ChildAvatar } from "@/components/shared/child-avatar";
import { cn } from "@/lib/utils";
import type { ChildProfile } from "@/types/database";

interface ChildTabSelectorProps {
  profiles: ChildProfile[];
  activeChildId: string;
  onActiveChildIdChange: (id: string) => void;
  className?: string;
}

export function ChildTabSelector({
  profiles,
  activeChildId,
  onActiveChildIdChange,
  className,
}: ChildTabSelectorProps) {
  if (profiles.length <= 1) return null;

  return (
    <Tabs
      value={activeChildId}
      onValueChange={onActiveChildIdChange}
      className={cn("min-w-0 w-full", className)}
    >
      <div className="-mx-3 min-w-0 overflow-x-auto px-3 scrollbar-none">
        <TabsList className="inline-flex h-auto w-max gap-0.5 rounded-lg border border-border bg-muted/70 p-0.5">
          {profiles.map((child) => {
            const accentColor = child.home_card_accent || "#8B5CF6";

            return (
              <TabsTrigger
                key={child.id}
                value={child.id}
                className={cn(
                  "relative h-auto min-h-10 shrink-0 gap-1.5 rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors",
                  "text-muted-foreground hover:text-foreground",
                  "data-active:bg-white data-active:text-foreground data-active:shadow-[0_1px_2px_rgba(0,0,0,0.06)]",
                )}
              >
                <ChildAvatar
                  name={child.name}
                  avatarUrl={child.avatar_url}
                  avatarPreference={child.avatar_preference}
                  avatarEmoji={child.avatar_emoji}
                  accentColor={accentColor}
                  className="size-5 shrink-0 rounded-md"
                  fallbackSizeClass="text-[10px]"
                />
                <span className="whitespace-nowrap">{child.name.split(" ")[0]}</span>
              </TabsTrigger>
            );
          })}
        </TabsList>
      </div>
    </Tabs>
  );
}
