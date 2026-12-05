import { PageHeader } from "@fabula/ui/components/page-header";
import { DragScroll } from "@fabula/ui/primitives/drag-scroll";
import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuPills,
} from "@fabula/ui/primitives/navigation-menu";
import { cn } from "@fabula/ui/utils/cn";
import { listItem } from "@fabula/ui/variants/list-item";
import {
  createFileRoute,
  Link,
  stripSearchParams,
} from "@tanstack/react-router";
import { Heart, Palette, Smile, UserRound } from "lucide-react";
import { z } from "zod";
import { pageTitle } from "../app/page-title";
import { useSession } from "../app/session";
import { AccountSection } from "../features/settings/account-section";
import { AppearanceSection } from "../features/settings/appearance-section";
import { AssistantSection } from "../features/settings/assistant-section";
import { InterestsSection } from "../features/settings/interests-section";
import { ProfileAvatar } from "../shared/profile-avatar";
import { useIsDesktop } from "../shared/use-is-desktop";

const sectionIds = ["account", "appearance", "interests", "assistant"] as const;

const sections = [
  {
    id: "account",
    label: "Account",
    description: "Your Google profile and account access.",
    icon: UserRound,
    Content: AccountSection,
  },
  {
    id: "appearance",
    label: "Appearance",
    description: "How Fabula looks to you.",
    icon: Palette,
    Content: AppearanceSection,
  },
  {
    id: "interests",
    label: "Reading interests",
    description: "What your recommendations start from.",
    icon: Heart,
    Content: InterestsSection,
  },
  {
    id: "assistant",
    label: "Assistant",
    description: "Who answers you, and how.",
    icon: Smile,
    Content: AssistantSection,
  },
] as const;

const settingsSearchSchema = z.object({
  section: z.enum(sectionIds).default("account").catch("account"),
});

export const Route = createFileRoute("/_app/settings")({
  validateSearch: settingsSearchSchema,
  search: { middlewares: [stripSearchParams({ section: "account" })] },
  loaderDeps: ({ search: { section } }) => ({ section }),
  loader: async ({ context: { orpc, queryClient }, deps: { section } }) => {
    if (section !== "interests") return;

    await Promise.all([
      queryClient.query(orpc.preferences.get.queryOptions()),
      queryClient.query(
        orpc.catalog.genres.queryOptions({ staleTime: "static" }),
      ),
    ]);
  },
  head: () => pageTitle("Settings"),
  component: SettingsPage,
});

function SettingsPage() {
  const search = Route.useSearch();
  const isDesktop = useIsDesktop();
  const { user } = useSession();
  const section = sections.find(({ id }) => id === search.section);

  if (!section) return null;

  const { Content } = section;

  return (
    <div className="mx-auto flex w-full max-w-5xl min-w-0 flex-col gap-6 md:flex-row md:items-start md:gap-12 md:pt-4">
      <div className="flex min-w-0 shrink-0 flex-col gap-6 md:sticky md:top-6 md:w-56">
        <div className="flex items-center gap-3 px-2.5 max-md:hidden">
          <ProfileAvatar name={user.name} image={user.image} />
          <span className="min-w-0">
            <span className="block truncate text-label">{user.name}</span>
            <span className="block truncate text-xs text-muted-foreground">
              {user.email}
            </span>
          </span>
        </div>
        <DragScroll className="-mx-1 px-1 max-md:border-b max-md:border-border max-md:pb-2 md:mx-0 md:overflow-visible md:px-0">
          <NavigationMenu
            aria-label="Settings sections"
            orientation={isDesktop ? "vertical" : "horizontal"}
            className="max-md:w-max"
          >
            <NavigationMenuPills className="rounded-lg" />
            <NavigationMenuList className="md:flex-col">
              {sections.map(({ id, label, icon: Icon }) => (
                <NavigationMenuItem key={id}>
                  <NavigationMenuLink
                    current={section.id === id}
                    render={
                      <Link
                        to="/settings"
                        search={{ section: id }}
                        activeOptions={{ exact: true }}
                      />
                    }
                    className={cn(listItem, "h-9 whitespace-nowrap")}
                  >
                    <Icon aria-hidden="true" className="max-sm:hidden" />
                    {label}
                  </NavigationMenuLink>
                </NavigationMenuItem>
              ))}
            </NavigationMenuList>
          </NavigationMenu>
        </DragScroll>
      </div>
      <div
        key={section.id}
        className="flex min-w-0 max-w-3xl flex-1 animate-fade-up flex-col gap-8"
      >
        <PageHeader title={section.label} description={section.description} />
        <Content />
      </div>
    </div>
  );
}
