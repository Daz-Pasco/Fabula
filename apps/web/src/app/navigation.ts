import { useMatchRoute } from "@tanstack/react-router";
import {
  BookOpen,
  Compass,
  House,
  Library,
  Settings,
  Users,
} from "lucide-react";

export const NAV_ITEMS = [
  { to: "/", label: "Overview", icon: House },
  {
    to: "/explore",
    label: "Explore",
    icon: Compass,
    contains: "/works/$workId",
  },
  { to: "/library", label: "My library", icon: Library },
  { to: "/reader", label: "Reader", icon: BookOpen },
  {
    to: "/friends",
    label: "Friends",
    icon: Users,
    contains: "/readers/$readerId",
  },
] as const;

export const SETTINGS_ITEM = {
  to: "/settings",
  label: "Settings",
  icon: Settings,
} as const;

const SECTIONS = [...NAV_ITEMS, SETTINGS_ITEM];

export function useCurrentSection() {
  const matchRoute = useMatchRoute();

  return SECTIONS.find(
    (section) =>
      matchRoute({ to: section.to }) ||
      ("contains" in section && matchRoute({ to: section.contains })),
  );
}
