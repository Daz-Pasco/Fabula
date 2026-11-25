import { useColorScheme } from "@fabula/ui/components/color-scheme";
import {
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
} from "@fabula/ui/primitives/popover";
import {
  SegmentedControl,
  SegmentedControlIndicator,
  SegmentedControlItem,
} from "@fabula/ui/primitives/segmented-control";
import { Separator } from "@fabula/ui/primitives/separator";
import { cn } from "@fabula/ui/utils/cn";
import { listItemVariants } from "@fabula/ui/variants/list-item";
import { railItem } from "@fabula/ui/variants/rail";
import { Link } from "@tanstack/react-router";
import { Palette } from "lucide-react";
import { COLOR_SCHEMES } from "../shared/color-schemes";
import { ProfileAvatar } from "../shared/profile-avatar";
import { SETTINGS_ITEM } from "./navigation";
import { useSession } from "./session";

export function AccountMenu({
  side = "right",
  onNavigate,
}: {
  side?: "right" | "top";
  onNavigate?: () => void;
}) {
  const { user } = useSession();
  const colorScheme = useColorScheme();

  return (
    <Popover>
      <PopoverTrigger
        aria-label="Account menu"
        className={cn(railItem, "cursor-pointer hover:opacity-85")}
      >
        <ProfileAvatar name={user.name} image={user.image} />
      </PopoverTrigger>
      <PopoverContent
        side={side}
        align="end"
        sideOffset={side === "right" ? 14 : 8}
        className="w-72 gap-0 p-2"
      >
        <PopoverTitle className="sr-only">Account</PopoverTitle>
        <div className="flex items-center gap-3 px-2 py-2">
          <ProfileAvatar name={user.name} image={user.image} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-medium">
              {user.name}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {user.email}
            </span>
          </span>
        </div>
        <Separator className="my-1.5" />
        <nav aria-label="Account" className="flex flex-col gap-0.5">
          <PopoverClose
            render={<Link to={SETTINGS_ITEM.to} onClick={onNavigate} />}
            className={listItemVariants()}
          >
            <SETTINGS_ITEM.icon aria-hidden="true" /> {SETTINGS_ITEM.label}
          </PopoverClose>
        </nav>
        <div className="flex items-center justify-between gap-2 py-1 pr-1 pl-2.5">
          <span className="inline-flex items-center gap-2 text-sm text-muted-foreground">
            <Palette aria-hidden="true" className="size-4" />
            Theme
          </span>
          <SegmentedControl
            aria-label="Theme"
            value={colorScheme.value === "system" ? null : colorScheme.value}
            onValueChange={(next, { event }) => {
              if (next) colorScheme.set(next, event?.target ?? null);
            }}
          >
            <SegmentedControlIndicator />
            {COLOR_SCHEMES.map(({ value, label, icon: Icon }) => (
              <SegmentedControlItem
                key={value}
                value={value}
                aria-label={`${label} theme`}
                className="w-8 px-0"
              >
                <Icon aria-hidden="true" className="size-3.5" />
              </SegmentedControlItem>
            ))}
          </SegmentedControl>
        </div>
      </PopoverContent>
    </Popover>
  );
}
