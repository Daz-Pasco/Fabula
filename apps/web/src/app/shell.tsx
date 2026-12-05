import { useSpotlightShortcut } from "@fabula/ui/components/spotlight";
import { Button } from "@fabula/ui/primitives/button";
import { Outlet } from "@tanstack/react-router";
import { Search } from "lucide-react";
import { useState } from "react";
import { Assistant } from "../features/assistant/assistant";
import { useIsDesktop } from "../shared/use-is-desktop";
import { MobileNavigation } from "./mobile-navigation";
import { Rail } from "./rail";
import { SearchDialog } from "./search-dialog";

export function Shell() {
  const isDesktop = useIsDesktop();
  const [isSearching, setIsSearching] = useState(false);
  const openSearch = () => setIsSearching(true);
  const searchShortcut = useSpotlightShortcut(openSearch);

  return (
    <div className="flex min-h-svh w-full bg-background text-foreground">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-70 focus:rounded-lg focus:bg-background focus:p-3 focus:shadow-md"
      >
        Skip to content
      </a>
      <Rail onSearch={openSearch} searchShortcut={searchShortcut} />
      <div className="flex min-w-0 flex-1 flex-col">
        {isDesktop ? null : (
          <header className="view-still-[header] sticky top-0 z-30 flex h-14 shrink-0 items-center justify-between border-b bg-background px-3 md:hidden">
            <MobileNavigation />
            <Button
              variant="ghost"
              size="icon-sm"
              aria-label="Search"
              onClick={openSearch}
            >
              <Search aria-hidden="true" />
            </Button>
          </header>
        )}
        <main
          id="main-content"
          tabIndex={-1}
          className="flex min-w-0 flex-1 flex-col outline-none"
        >
          <div className="mx-auto flex w-full max-w-340 min-w-0 flex-1 flex-col gap-6 px-4 py-5 pb-24 sm:px-6 lg:px-8 lg:py-6">
            <Outlet />
          </div>
        </main>
      </div>
      <Assistant />
      <SearchDialog open={isSearching} onClose={() => setIsSearching(false)} />
    </div>
  );
}
