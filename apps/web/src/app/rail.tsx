import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPills,
} from "@fabula/ui/primitives/navigation-menu";
import {
  createTooltipController,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@fabula/ui/primitives/tooltip";
import { railButton, railCapsule, railItem } from "@fabula/ui/variants/rail";
import { Link } from "@tanstack/react-router";
import { LogOut, Search } from "lucide-react";
import { useState } from "react";
import { AccountMenu } from "./account-menu";
import { BrandMark } from "./brand";
import { NAV_ITEMS, useCurrentSection } from "./navigation";
import { useSignOut } from "./use-sign-out";

export function Rail({
  onSearch,
  searchShortcut,
}: {
  onSearch: () => void;
  searchShortcut: { text: string; ariaKeyshortcuts: string };
}) {
  const section = useCurrentSection();
  const signOut = useSignOut();
  const [tooltip] = useState(() =>
    createTooltipController<{ label: string; shortcut?: string }>(),
  );

  return (
    <aside className="view-still-[rail] sticky top-0 z-40 hidden h-svh w-19 shrink-0 flex-col items-center justify-between gap-3 overflow-y-auto py-5 pl-4 md:flex">
      <div className={railCapsule}>
        <TooltipTrigger
          controller={tooltip}
          payload={{ label: "Fabula" }}
          render={<Link to="/" />}
          aria-label="Fabula, overview"
          className={railButton}
        >
          <BrandMark className="size-5" />
        </TooltipTrigger>
        <TooltipTrigger
          controller={tooltip}
          payload={{ label: "Search", shortcut: searchShortcut.text }}
          aria-label="Search"
          aria-keyshortcuts={searchShortcut.ariaKeyshortcuts}
          onClick={onSearch}
          className={railButton}
        >
          <Search aria-hidden="true" />
        </TooltipTrigger>
      </div>
      <NavigationMenu
        orientation="vertical"
        aria-label="Main navigation"
        className={railCapsule}
      >
        <NavigationMenuPills className="rounded-full" />
        <NavigationMenuList className="flex-col">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavigationMenuItem key={to}>
              <TooltipTrigger
                controller={tooltip}
                payload={{ label }}
                render={
                  <NavigationMenuLink
                    current={to === section?.to}
                    render={<Link to={to} />}
                    className={railItem}
                  />
                }
                aria-label={label}
              >
                <Icon aria-hidden="true" />
              </TooltipTrigger>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>
      <div className="flex flex-col items-center gap-1.5">
        <TooltipTrigger
          controller={tooltip}
          payload={{ label: "Sign out" }}
          aria-label="Sign out"
          disabled={signOut.isPending}
          onClick={() => signOut.mutate()}
          className={railButton}
        >
          <LogOut aria-hidden="true" />
        </TooltipTrigger>
        <AccountMenu />
      </div>
      <Tooltip controller={tooltip} delay={120}>
        <TooltipContent<{ label: string; shortcut?: string }>
          side="right"
          sideOffset={14}
          sliding
        >
          {({ payload }) => (
            <>
              {payload?.label}
              {payload?.shortcut ? (
                <kbd className="text-2xs text-muted-foreground">
                  {payload.shortcut}
                </kbd>
              ) : null}
            </>
          )}
        </TooltipContent>
      </Tooltip>
    </aside>
  );
}
