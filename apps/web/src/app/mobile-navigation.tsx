import { Button } from "@fabula/ui/primitives/button";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@fabula/ui/primitives/sheet";
import { buttonVariants } from "@fabula/ui/variants/button";
import { listItemVariants } from "@fabula/ui/variants/list-item";
import { Link } from "@tanstack/react-router";
import { LogOut, Menu } from "lucide-react";
import { useState } from "react";
import { AccountMenu } from "./account-menu";
import { BrandMark } from "./brand";
import { NAV_ITEMS, useCurrentSection } from "./navigation";
import { useSession } from "./session";
import { useSignOut } from "./use-sign-out";

export function MobileNavigation() {
  const [open, setOpen] = useState(false);
  const { user } = useSession();
  const signOut = useSignOut();
  const section = useCurrentSection();
  const close = () => setOpen(false);

  return (
    <Sheet side="left" open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className={buttonVariants({
          variant: "outline",
          size: "icon-sm",
          className: "md:hidden",
        })}
        aria-label="Open navigation"
      >
        <Menu aria-hidden="true" />
      </SheetTrigger>
      <SheetContent
        className="flex w-[min(20rem,88vw)] flex-col gap-0 p-0"
        closeLabel="Close navigation"
      >
        <SheetHeader className="border-b px-5 py-4 pr-12">
          <SheetTitle className="flex items-center gap-2.5 text-sm">
            <BrandMark className="size-6" />
            Fabula
          </SheetTitle>
        </SheetHeader>
        <nav
          aria-label="Main navigation"
          className="flex flex-1 flex-col gap-1 overflow-y-auto p-4"
        >
          {NAV_ITEMS.map((item, index) => {
            const Icon = item.icon;

            return (
              <Link
                key={item.to}
                to={item.to}
                onClick={close}
                className={listItemVariants({
                  active: item === section,
                  size: "lg",
                  className: "animate-fade-up",
                })}
                style={{ animationDelay: `${120 + index * 40}ms` }}
              >
                <Icon aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
        <div className="flex items-center gap-3 border-t p-3">
          <AccountMenu side="top" onNavigate={close} />
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium">
              {user.name}
            </span>
            <span className="block truncate text-xs text-muted-foreground">
              {user.email}
            </span>
          </span>
          <Button
            variant="muted"
            size="icon"
            aria-label="Sign out"
            disabled={signOut.isPending}
            onClick={() => signOut.mutate()}
          >
            <LogOut aria-hidden="true" />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
